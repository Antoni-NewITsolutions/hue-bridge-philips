import argparse
import copy
import json
import os
from pathlib import Path
import secrets
import threading
import time
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from .bridge import Bridge, COLLECTIONS, HueError, clean, light_state, plan_device_replacement, plan_restore, validate_snapshot

ROOT = Path(__file__).resolve().parent.parent
STATIC = Path(__file__).parent / 'static'



def restore_bridge_paths(value, key):
    marker = '/api/<application-key>/'
    replacement = '/api/' + urllib.parse.quote(key, safe='') + '/'
    if isinstance(value, str):
        return value.replace(marker, replacement)
    if isinstance(value, list):
        return [restore_bridge_paths(item, key) for item in value]
    if isinstance(value, dict):
        return {name: restore_bridge_paths(item, key) for name, item in value.items()}
    return value

def private_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    temp = path.with_suffix('.tmp')
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as out:
        json.dump(value, out, indent=2, ensure_ascii=False)
    os.chmod(temp, 0o600)
    os.replace(temp, path)


class Studio:
    def __init__(self, data_dir, export):
        self.directory = Path(data_dir)
        self.directory.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.lock = threading.Lock()
        self.bridge = None
        self.api_v2 = {'available': False, 'status': 'unconfirmed'}
        self.device_scan = None
        self.token = secrets.token_urlsafe(32)
        self.plans = {}
        self.data = {'config': {'name': 'Mi hogar'}, **{k: {} for k in COLLECTIONS}}
        if export.exists():
            self.data = validate_snapshot(json.loads(export.read_text()))
        self.profiles = {}
        profile_file = self.directory / 'bridges.json'
        if profile_file.exists():
            self.profiles = json.loads(profile_file.read_text())
        old = ROOT / '.hue-config.json'
        if old.exists():
            try:
                config = json.loads(old.read_text())
                if config.get('bridgeIp') and config.get('username'):
                    self.profiles.setdefault(config['bridgeIp'], {'key': config['username'], 'legacy': False, 'name': 'Bridge del proyecto'})
            except (ValueError, OSError):
                pass

    def state(self):
        config = self.data.get('config', {})
        model = config.get('modelid')
        model_names = {'BSB001': 'Hue Bridge (1.ª generación)',
                       'BSB002': 'Hue Bridge (2.ª generación)',
                       'BSB003': 'Hue Bridge Pro'}
        bridge_info = {
            'name': config.get('name'), 'model': model,
            'model_name': model_names.get(model, model or 'Modelo no informado'),
            'bridge_id': config.get('bridgeid'), 'firmware': config.get('swversion'),
            'api_v1': config.get('apiversion'), 'zigbee_channel': config.get('zigbeechannel'),
            'connected': self.bridge is not None,
            'transport': ('HTTP' if self.bridge.legacy else 'HTTPS') if self.bridge else None,
            'api_v2': dict(self.api_v2) if self.bridge else {'available': False, 'status': 'unconfirmed'},
            'counts': {kind: len(self.data.get(kind, {})) for kind in ('lights', 'sensors', 'groups', 'scenes')}
        }
        return {'resources': clean(self.data), 'connected': self.bridge is not None,
                'host': self.bridge.host if self.bridge else None,
                'bridge': bridge_info,
                'backup_count': sum(1 for path in (self.directory / 'backups').glob('*.json') if path.is_file()),
                'profiles': [{'host': host, 'name': p.get('name', host), 'legacy': p.get('legacy', False)} for host, p in self.profiles.items()]}

    def require_bridge(self):
        if not self.bridge:
            raise HueError('Conecta un bridge para realizar cambios. La exploración es de solo lectura.')
        return self.bridge

    def backup(self, label='manual'):
        bridge = self.require_bridge()
        data = bridge.snapshot(detailed=True)
        stamp = datetime.now(timezone.utc).isoformat()
        value = {'format': 'hue-studio', 'version': 1, 'created_at': stamp,
                 'bridge_id': data['config'].get('bridgeid'), 'label': label, 'resources': data}
        name = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S') + '-' + secrets.token_hex(3) + '.json'
        private_json(self.directory / 'backups' / name, value)
        self.data = data
        return name

    def backups(self):
        result = []
        for p in sorted((self.directory / 'backups').glob('*.json'), reverse=True):
            try:
                value = json.loads(p.read_text())
                result.append({'file': p.name, 'created_at': value.get('created_at'),
                               'label': value.get('label', 'importado'), 'name': value['resources']['config'].get('name'),
                               'size': p.stat().st_size})
            except (OSError, ValueError, KeyError):
                continue
        return result

    def read_backup(self, name):
        if not isinstance(name, str) or Path(name).name != name or not name.endswith('.json'):
            raise HueError('Nombre de copia inválido.')
        return json.loads((self.directory / 'backups' / name).read_text())

    def start_device_scan(self):
        bridge = self.require_bridge()
        if self.device_scan and self.device_scan.get('host') == bridge.host:
            return {'active': True, 'started': self.device_scan['started_kinds'],
                    'warnings': self.device_scan['warnings'], 'existing': True}
        before = {kind: set(self.data.get(kind, {})) for kind in ('lights', 'sensors')}
        started, warnings = [], []
        for kind in ('lights', 'sensors'):
            try:
                bridge.request('POST', '/' + kind)
                started.append(kind)
            except HueError as exc:
                warnings.append(f'{kind}: {exc}')
        if not started:
            raise HueError('El Bridge no pudo iniciar la búsqueda de luces ni sensores. ' + '; '.join(warnings))
        self.device_scan = {'host': bridge.host, 'started_at': time.monotonic(),
                            'before': before, 'started_kinds': started, 'warnings': warnings}
        return {'active': True, 'started': started, 'warnings': warnings, 'existing': False}

    def device_scan_status(self):
        scan = self.device_scan
        if not scan or not self.bridge or scan['host'] != self.bridge.host:
            return {'active': False, 'complete': True, 'new_devices': [], 'warnings': []}
        active, warnings = False, list(scan['warnings'])
        for kind in scan['started_kinds']:
            try:
                result = self.bridge.request('GET', '/' + kind + '/new')
                if isinstance(result, dict) and str(result.get('lastscan', '')).lower() == 'active':
                    active = True
            except HueError as exc:
                warning = f'{kind}: {exc}'
                if warning not in warnings:
                    warnings.append(warning)
        if active:
            return {'active': True, 'complete': False,
                    'elapsed': int(time.monotonic() - scan['started_at']),
                    'started': scan['started_kinds'], 'warnings': warnings}
        try:
            current = self.bridge.snapshot()
        except HueError as exc:
            return {'active': False, 'complete': False, 'error': str(exc),
                    'new_devices': [], 'warnings': warnings}
        new_devices = []
        for kind in scan['started_kinds']:
            for rid in sorted(set(current.get(kind, {})) - scan['before'].get(kind, set())):
                resource = current[kind][rid]
                new_devices.append({'kind': kind, 'id': rid, 'name': resource.get('name', rid),
                                    'model': resource.get('modelid'), 'type': resource.get('type')})
        self.data = current
        self.device_scan = None
        return {'active': False, 'complete': True, 'new_devices': new_devices, 'warnings': warnings}

    def act(self, route, body):
        if route == '/api/connect':
            host = body.get('host', '').strip()
            profile = self.profiles.get(host, {})
            bridge = Bridge(host, body.get('key') or profile.get('key', ''), bool(body.get('legacy', False)))
            if body.get('pair'):
                bridge.pair()
            if not bridge.key:
                raise HueError('Vincula el bridge con el botón físico o introduce una clave de aplicación.')
            data = bridge.snapshot()
            api_v2 = bridge.api_v2_status()
            self.bridge, self.data = bridge, data
            self.api_v2 = api_v2
            self.device_scan = None
            self.plans.clear()
            self.profiles[host] = {'key': bridge.key, 'legacy': bridge.legacy, 'name': data['config'].get('name', host)}
            private_json(self.directory / 'bridges.json', self.profiles)
            return self.state()
        if route == '/api/disconnect':
            self.bridge = None
            self.api_v2 = {'available': False, 'status': 'unconfirmed'}
            self.device_scan = None
            self.plans.clear()
            return self.state()
        if route == '/api/device-scan':
            return self.start_device_scan()
        if route == '/api/refresh':
            bridge = self.require_bridge()
            self.data = bridge.snapshot()
            self.api_v2 = bridge.api_v2_status()
            return self.state()
        if route == '/api/backup':
            return {'file': self.backup()}
        if route == '/api/import':
            resources = validate_snapshot(body.get('backup'))
            name = 'import-' + secrets.token_hex(8) + '.json'
            private_json(self.directory / 'backups' / name, {'format': 'hue-studio', 'version': 1,
                'created_at': datetime.now(timezone.utc).isoformat(), 'label': 'importado', 'resources': resources})
            return {'file': name}
        if route == '/api/preview':
            bridge = self.require_bridge()
            source = self.read_backup(body.get('file'))
            target = bridge.snapshot()
            plan = plan_restore(source, target)
            pid = secrets.token_urlsafe(24)
            self.plans = {pid: {'source': source, 'plan': plan, 'host': bridge.host, 'created': time.monotonic()}}
            return {**plan, 'plan_id': pid}
        if route == '/api/replacement-preview':
            bridge = self.require_bridge()
            kind, old_id, new_id = body.get('kind'), str(body.get('old_id', '')), str(body.get('new_id', ''))
            target = bridge.snapshot(detailed=True)
            plan = plan_device_replacement(target, kind, old_id, new_id)
            pid = secrets.token_urlsafe(24)
            self.plans = {pid: {'kind': 'replacement', 'plan': plan, 'host': bridge.host, 'created': time.monotonic()}}
            return {**plan, 'plan_id': pid}
        if route == '/api/replacement-apply':
            bridge = self.require_bridge()
            stored = self.plans.pop(body.get('plan_id', ''), None)
            if not stored or stored.get('kind') != 'replacement' or stored['host'] != bridge.host or time.monotonic() - stored['created'] > 600:
                raise HueError('La vista previa ha caducado. Genera una nueva.')
            plan = stored['plan']
            if not plan.get('eligible'):
                raise HueError('La vista previa encontró referencias que no se pueden sustituir con seguridad.')
            current = bridge.snapshot(detailed=True)
            if plan_device_replacement(current, plan['kind'], plan['old_id'], plan['new_id']) != plan:
                raise HueError('La configuración cambió desde la vista previa. Revisa una nueva antes de continuar.')
            recovery = self.backup('antes de sustituir dispositivo')
            current = bridge.snapshot(detailed=True)
            if plan_device_replacement(current, plan['kind'], plan['old_id'], plan['new_id']) != plan:
                raise HueError('El bridge cambió mientras se creaba la copia. Genera una vista previa nueva.')
            completed, error = [], None
            for operation in plan['updates']:
                try:
                    payload = restore_bridge_paths(operation['body'], bridge.key)
                    bridge.request(operation['method'], operation['path'], payload)
                    completed.append(operation['description'])
                    time.sleep(.12)
                except HueError as exc:
                    error = str(exc)
                    break
            if not error:
                try:
                    current = bridge.snapshot(detailed=True)
                    remaining = plan_device_replacement(current, plan['kind'], plan['old_id'], plan['new_id'])
                    has_references = any(item['kind'] != plan['kind'] for item in remaining['updates'])
                    if has_references or remaining['blockers']:
                        error = 'La verificación encontró referencias al dispositivo anterior. Se conserva y no se eliminará.'
                    elif plan['new_id'] not in current[plan['kind']]:
                        error = 'El dispositivo nuevo ya no está en el bridge. Se conserva el anterior.'
                    elif current[plan['kind']][plan['new_id']].get('name') != plan['old_name']:
                        error = 'La verificación no confirmó el nombre en el dispositivo nuevo. Se conserva el anterior.'
                    else:
                        for operation in plan['updates']:
                            if operation['path'].endswith('/state') and operation['kind'] == 'lights':
                                live_state = current['lights'][plan['new_id']].get('state', {})
                                if any(live_state.get(key) != value for key, value in operation['body'].items()):
                                    error = 'La verificación no confirmó el estado copiado. Se conserva el anterior.'
                                    break
                            if operation['path'].endswith('/config') and operation['kind'] in ('lights', 'sensors'):
                                live_config = current[operation['kind']][plan['new_id']].get('config', {})
                                if any(live_config.get(key) != value for key, value in operation['body'].items()):
                                    error = 'La verificación no confirmó los ajustes copiados. Se conserva el anterior.'
                                    break
                except HueError:
                    error = 'No se pudo verificar el cambio en el bridge. Se conserva el dispositivo anterior.'
            if not error:
                try:
                    bridge.request('DELETE', f"/{plan['kind']}/{plan['old_id']}")
                    time.sleep(.12)
                    current = bridge.snapshot(detailed=True)
                    if plan['old_id'] in current[plan['kind']]:
                        error = 'El bridge no confirmó la retirada del dispositivo anterior.'
                    else:
                        completed.append('Retirar el dispositivo anterior')
                except HueError as exc:
                    error = str(exc)
                    try:
                        if plan['old_id'] not in bridge.snapshot()[plan['kind']]:
                            error = None
                            completed.append('Retirar el dispositivo anterior')
                    except HueError:
                        pass
            try:
                self.data = bridge.snapshot()
            except HueError:
                pass
            report = {'success': not error, 'error': error, 'completed': completed,
                      'total': len(plan['updates']) + 1, 'old_name': plan['old_name'],
                      'new_name': plan['old_name'], 'recovery_backup': recovery}
            private_json(self.directory / 'last-replacement.json', report)
            return report
        if route == '/api/restore':
            bridge = self.require_bridge()
            stored = self.plans.pop(body.get('plan_id', ''), None)
            if not stored or stored['host'] != bridge.host or time.monotonic() - stored['created'] > 600:
                raise HueError('La vista previa ha caducado. Genera una nueva.')
            plan = plan_restore(stored['source'], bridge.snapshot())
            if plan != stored['plan']:
                raise HueError('La configuración destino ha cambiado. Revisa una nueva vista previa.')
            recovery = self.backup('antes de restaurar')
            if plan_restore(stored['source'], self.data) != plan:
                raise HueError('El destino cambió mientras se creaba la copia previa. Genera otra vista previa.')
            completed, mappings = [], {}
            error = None
            for operation in plan['operations']:
                payload = copy.deepcopy(operation['body'])
                if isinstance(payload.get('group'), str) and payload['group'].startswith('@group:'):
                    payload['group'] = mappings[payload['group']]
                try:
                    result = bridge.request(operation['method'], operation['path'], payload)
                    if operation['method'] == 'POST' and operation['kind'] == 'groups':
                        mappings['@group:' + operation['id']] = str(result[0]['success']['id'])
                    completed.append(operation)
                    time.sleep(.15)
                except (HueError, KeyError, IndexError, TypeError) as exc:
                    error = str(exc)
                    break
            report = {'completed': len(completed), 'total': len(plan['operations']), 'error': error,
                      'recovery_backup': recovery, 'skipped': plan['skipped']}
            private_json(self.directory / 'last-restore.json', report)
            try:
                self.data = bridge.snapshot()
            except HueError:
                report['refresh_error'] = 'No se pudo actualizar el estado; vuelve a conectar el bridge.'
            return report
        if route in ('/api/scene-read', '/api/scene-members'):
            bridge = self.require_bridge()
            self.data = bridge.snapshot()
            sid = body.get('id')
            if body.get('bridge') != self.data['config'].get('bridgeid') or sid not in self.data['scenes']:
                raise HueError('La escena o el Bridge activo ha cambiado.')
            path = '/scenes/' + sid
            scene = bridge.request('GET', path)
            previous = scene.get('lights', list(scene.get('lightstates', {})))
            if route == '/api/scene-read':
                return scene
            lights = body.get('lights')
            if not isinstance(lights, list) or not lights or any(
                    not isinstance(lid, str) or lid not in self.data['lights'] for lid in lights):
                raise HueError('Selecciona al menos una luz disponible.')
            if sorted(previous) != sorted(body.get('previous', [])):
                raise HueError('Los dispositivos han cambiado. Vuelve a abrir la escena.')
            needs_copy = scene.get('type') == 'GroupScene' or bool(scene.get('locked'))
            if needs_copy != body.get('copy'):
                raise HueError('Las propiedades de la escena han cambiado.')
            lights = list(dict.fromkeys(lights))
            changes = body.get('states', {})
            if not isinstance(changes, dict) or any(
                    lid not in lights or not isinstance(settings, dict) or
                    set(settings) - {'on', 'bri'} or
                    ('on' in settings and type(settings['on']) is not bool) or
                    ('bri' in settings and (type(settings['bri']) is not int or not 1 <= settings['bri'] <= 254))
                    for lid, settings in changes.items()):
                raise HueError('Ajustes de luz inválidos.')
            if needs_copy:
                name = str(body.get('name') or '').strip()
                if not 1 <= len(name) <= 32:
                    raise HueError('Escribe un nombre de hasta 32 caracteres.')
                states = {}
                for lid in lights:
                    saved = scene.get('lightstates', {}).get(lid)
                    if lid in previous and saved is None:
                        raise HueError('Falta el estado guardado de una luz de la escena original.')
                    states[lid] = {**(saved or light_state(self.data['lights'][lid]['state'])), **changes.get(lid, {})}
                result = bridge.request('POST', '/scenes', {'type': 'LightScene', 'name': name,
                    'lights': lights, 'lightstates': states, 'recycle': False})
                sid = result[0]['success']['id']
            else:
                if set(lights) != set(previous):
                    bridge.request('PUT', path, {'lights': lights})
                for lid, settings in changes.items():
                    bridge.request('PUT', path + '/lightstates/' + lid, settings)
            self.data = bridge.snapshot()
            actual = bridge.request('GET', '/scenes/' + sid)
            if set(actual.get('lights', [])) != set(lights) or any(
                    actual.get('lightstates', {}).get(lid, {}).get(k) != v
                    for lid, settings in changes.items() for k, v in settings.items()):
                raise HueError('El Bridge no confirmó todos los cambios. Revisa la escena.')
            return {'id': sid}
        if route == '/api/assignment':
            bridge = self.require_bridge()
            self.data = bridge.snapshot()
            light, target, origin = (body.get(key) for key in ('light', 'target', 'origin'))
            groups = self.data['groups']
            if body.get('bridge') != self.data['config'].get('bridgeid'):
                raise HueError('El Bridge activo ha cambiado.')
            if light not in self.data['lights'] or groups.get(target, {}).get('type') not in ('Zone', 'Room'):
                raise HueError('El dispositivo o el destino ya no están disponibles.')
            if origin and (origin == target or groups[target]['type'] != 'Zone' or
                           groups.get(origin, {}).get('type') != 'Zone' or light not in groups[origin]['lights']):
                raise HueError('La zona de origen ha cambiado.')
            if light not in groups[target]['lights']:
                bridge.request('PUT', '/groups/' + target, {'lights': groups[target]['lights'] + [light]})
            self.data = bridge.snapshot()
            if light not in self.data['groups'].get(target, {}).get('lights', []):
                raise HueError('El Bridge no confirmó la asignación al destino.')
            if origin:
                try:
                    members = self.data['groups'][origin]['lights']
                    bridge.request('PUT', '/groups/' + origin, {'lights': [lid for lid in members if lid != light]})
                    self.data = bridge.snapshot()
                    if light in self.data['groups'].get(origin, {}).get('lights', []):
                        raise HueError('La luz sigue en la zona de origen.')
                except (KeyError, HueError) as exc:
                    raise HueError('Destino confirmado. Revisa la zona de origen: ' + str(exc)) from exc
            return {'success': True}
        if route == '/api/resource':
            bridge = self.require_bridge()
            kind, rid = body.get('kind'), str(body.get('id', ''))
            method, payload = body.get('method', 'PUT'), body.get('data', {})
            section = body.get('section', '')
            if kind not in COLLECTIONS or not isinstance(payload, dict):
                raise HueError('Recurso inválido.')
            if method not in ('POST', 'PUT', 'DELETE'):
                raise HueError('Operación no admitida.')
            if method != 'POST' and rid not in self.data.get(kind, {}) and not (kind == 'groups' and rid == '0' and section == 'action'):
                raise HueError('El recurso ya no existe; actualiza la vista.')
            allowed_sections = {'lights': ('', 'state', 'config'), 'groups': ('', 'action'), 'sensors': ('', 'config')}
            if section not in allowed_sections.get(kind, ('',)):
                raise HueError('Propiedad no editable.')
            if method == 'POST' and kind not in ('groups', 'scenes', 'schedules', 'rules'):
                raise HueError('Empareja los dispositivos físicos con la aplicación Hue.')
            if method == 'DELETE':
                if section or rid == '0' and kind == 'groups' or rid not in self.data[kind]:
                    raise HueError('Selecciona un recurso eliminable del Bridge.')
                if type(body.get('backup', True)) is not bool:
                    raise HueError('La opción de copia debe ser verdadera o falsa.')
            if method == 'PUT' and not section and kind in ('lights', 'sensors') and set(payload) - {'name'}:
                raise HueError('Edita el nombre aquí; el estado y la configuración tienen su propio editor.')
            if method == 'DELETE' and body.get('backup', True):
                self.backup('antes de eliminar')
            path = '/' + kind + (('/' + rid) if method != 'POST' else '') + (('/' + section) if section else '')
            result = bridge.request(method, path, payload if method != 'DELETE' else None)
            try:
                self.data = bridge.snapshot()
            except HueError:
                return {'result': clean(result), 'warning': 'Cambio enviado. No se pudo actualizar la vista; pulsa Actualizar.'}
            return {'result': clean(result)}
        raise HueError('Operación desconocida.')


class Handler(BaseHTTPRequestHandler):
    server_version = 'HueStudio/1.0'

    def log_message(self, *_):
        pass

    @property
    def studio(self):
        return self.server.studio

    def send(self, status, data, content_type='application/json; charset=utf-8'):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}')

    def do_GET(self):
        if not self.valid_host():
            self.send(403, {'error': 'Host no permitido.'})
            return
        path = urllib.parse.urlsplit(self.path).path
        try:
            if path == '/api/state':
                with self.studio.lock:
                    value = {**self.studio.state(), 'token': self.studio.token}
                self.send(200, value)
            elif path == '/api/device-scan':
                with self.studio.lock:
                    value = self.studio.device_scan_status()
                self.send(200, value)
            elif path == '/api/backups':
                self.send(200, self.studio.backups())
            elif path.startswith('/api/download/'):
                self.send(200, self.studio.read_backup(path.removeprefix('/api/download/')))
            elif path == '/api/discover':
                with urllib.request.urlopen('https://discovery.meethue.com/', timeout=8) as response:
                    data = json.load(response)
                self.send(200, data)
            elif path in ('/', '/app.js', '/i18n.js', '/style.css'):
                name = {'/': 'index.html', '/app.js': 'app.js', '/i18n.js': 'i18n.js', '/style.css': 'style.css'}[path]
                mime = {'/': 'text/html', '/app.js': 'text/javascript', '/i18n.js': 'text/javascript', '/style.css': 'text/css'}[path]
                self.send(200, (STATIC / name).read_bytes(), mime + '; charset=utf-8')
            elif path in ('/bridge-bsb001.jpg', '/bridge-bsb002.png', '/bridge-bsb003.png'):
                mime = 'image/jpeg' if path.endswith('.jpg') else 'image/png'
                self.send(200, (STATIC / path[1:]).read_bytes(), mime)
            elif path in ('/hue_logo.svg', '/favicon.svg', '/favicon.ico', '/bridge-illustration.svg'):
                file_name = {'/hue_logo.svg': 'hue_logo.svg', '/favicon.svg': 'hue_logo.svg', '/favicon.ico': 'favicon.ico', '/bridge-illustration.svg': 'bridge-illustration.svg'}[path]
                mime = {'/hue_logo.svg': 'image/svg+xml', '/favicon.svg': 'image/svg+xml', '/favicon.ico': 'image/x-icon', '/bridge-illustration.svg': 'image/svg+xml'}[path]
                if path == '/favicon.ico':
                    self.send(200, (STATIC / file_name).read_bytes(), mime)
                else:
                    self.send(200, (STATIC / file_name).read_bytes(), mime + '; charset=utf-8')
            else:
                self.send(404, {'error': 'No encontrado.'})
        except Exception:
            self.send(400, {'error': 'No se pudo cargar el recurso. Para descubrir el bridge necesitas Internet; también puedes introducir su IP.'})

    def do_POST(self):
        origin = self.headers.get('Origin')
        allowed = (f'http://127.0.0.1:{self.server.server_port}', f'http://localhost:{self.server.server_port}')
        if not self.valid_host() or (origin and origin not in allowed) or not secrets.compare_digest(self.headers.get('X-Hue-Token', ''), self.studio.token):
            self.send(403, {'error': 'Sesión inválida. Recarga la página.'})
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 20_000_000:
                raise HueError('El archivo debe tener menos de 20 MB.')
            body = json.loads(self.rfile.read(size))
            if not isinstance(body, dict):
                raise HueError('Solicitud inválida.')
            if not self.studio.lock.acquire(blocking=False):
                self.send(409, {'error': 'Hay otra operación en curso. Espera a que termine.'})
                return
            try:
                result = self.studio.act(self.path, body)
            finally:
                self.studio.lock.release()
            self.send(200, result)
        except (HueError, ValueError, FileNotFoundError) as exc:
            self.send(400, {'error': str(exc)})
        except Exception:
            self.send(500, {'error': 'No se pudo completar la operación. Actualiza el estado antes de reintentarlo.'})


def main():
    parser = argparse.ArgumentParser(description='Hue Studio · administración local de Philips Hue')
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--data-dir', type=Path, default=ROOT / '.hue-studio')
    parser.add_argument('--export', type=Path, default=ROOT / 'hue-export.json')
    args = parser.parse_args()
    studio = Studio(args.data_dir, args.export)
    server = ThreadingHTTPServer(('127.0.0.1', args.port), Handler)
    server.studio = studio
    url = f'http://127.0.0.1:{server.server_port}'
    print(f'Hue Studio → {url}\nCtrl+C para salir. Modo exploración hasta conectar un bridge.', flush=True)
    if not args.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
