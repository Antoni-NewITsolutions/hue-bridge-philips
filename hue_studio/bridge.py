"""Hue v1 transport and conservative, reviewable restore planning."""
import copy
import ipaddress
import json
import re
import ssl
import urllib.error
import urllib.parse
import urllib.request

COLLECTIONS = ('lights', 'groups', 'scenes', 'sensors', 'schedules', 'rules', 'resourcelinks')


class HueError(Exception):
    pass


def clean(data):
    """Never send application credentials to the browser or backup files."""
    if isinstance(data, dict):
        return {k: clean(v) for k, v in data.items()
                if k.lower() not in ('whitelist', 'username', 'clientkey', 'applicationkey', 'password')}
    if isinstance(data, list):
        return [clean(v) for v in data]
    if isinstance(data, str):
        return re.sub(r'/api/[^/]+/', '/api/<application-key>/', data)
    return data


def validate_snapshot(value):
    if not isinstance(value, dict):
        raise HueError('Se necesita un backup Hue Studio o una exportación completa de la API v1.')
    data = value.get('resources', value)
    if not isinstance(data, dict) or not isinstance(data.get('lights'), dict) or not isinstance(data.get('config'), dict):
        raise HueError('Exportación inválida: faltan lights y config de la API v1.')
    for kind in COLLECTIONS:
        items = data.get(kind, {})
        if not isinstance(items, dict) or any(not isinstance(v, dict) for v in items.values()):
            raise HueError(f'Colección inválida: {kind}.')
        if any(not re.fullmatch(r'[A-Za-z0-9_-]+', str(k)) for k in items):
            raise HueError(f'Identificador inválido en {kind}.')
    return clean(copy.deepcopy(data))


class Bridge:
    def __init__(self, host, key='', legacy=False):
        try:
            address = ipaddress.ip_address(host)
        except ValueError as exc:
            raise HueError('Introduce la dirección IP local del bridge, sin http ni puerto.') from exc
        if not address.is_private or address.is_loopback or address.is_unspecified or address.is_multicast or address.is_link_local:
            raise HueError('Solo se admiten direcciones IP de una red privada local.')
        self.host, self.key, self.legacy = str(address), key, legacy
        hostpart = f'[{address}]' if address.version == 6 else str(address)
        self.base = ('http' if legacy else 'https') + '://' + hostpart
        # Hue uses a local certificate. This context is scoped to this private-IP bridge.
        context = ssl._create_unverified_context()
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}),
                                                 urllib.request.HTTPSHandler(context=context))

    def request(self, method, path='', body=None, pairing=False):
        key = urllib.parse.quote(self.key, safe='')
        url = self.base + ('/api' if pairing else '/api/' + key + path)
        request = urllib.request.Request(url, method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={'Content-Type': 'application/json', 'Accept': 'application/json'})
        try:
            with self.opener.open(request, timeout=12) as response:
                result = json.load(response)
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
            raise HueError('No se pudo comunicar con el bridge. Comprueba IP, red, protocolo y autorización.') from exc
        errors = [r['error'] for r in result if isinstance(r, dict) and 'error' in r] if isinstance(result, list) else []
        if errors:
            if any(e.get('type') == 101 for e in errors):
                raise HueError('Pulsa el botón físico del bridge y vuelve a vincular en los próximos 30 segundos.')
            raise HueError('; '.join(str(e.get('description', e)) for e in errors))
        return result

    def pair(self):
        result = self.request('POST', body={'devicetype': 'hue-studio#python'}, pairing=True)
        try:
            self.key = result[0]['success']['username']
        except (KeyError, IndexError, TypeError) as exc:
            raise HueError('El bridge no devolvió una credencial válida.') from exc

    def snapshot(self, detailed=False):
        data = self.request('GET')
        if detailed:
            # The collection endpoint omits lightstates; fetch each scene for a restorable backup.
            import time
            for rid in data.get('scenes', {}):
                data['scenes'][rid] = self.request('GET', '/scenes/' + rid)
                time.sleep(.12)
        return validate_snapshot(data)

    def api_v2_status(self):
        """Probe the authenticated v2 bridge endpoint without changing resources."""
        if self.legacy:
            return {'available': False, 'status': 'https_required'}
        hostpart = f'[{self.host}]' if ':' in self.host else self.host
        request = urllib.request.Request(
            f'https://{hostpart}/clip/v2/resource/bridge', method='GET',
            headers={'Accept': 'application/json', 'hue-application-key': self.key})
        try:
            with self.opener.open(request, timeout=5) as response:
                result = json.load(response)
            available = isinstance(result, dict) and isinstance(result.get('data'), list)
            return {'available': available, 'status': 'available' if available else 'unconfirmed'}
        except (urllib.error.URLError, TimeoutError, OSError, ValueError):
            return {'available': False, 'status': 'unconfirmed'}


def light_state(state):
    result = {k: state[k] for k in ('on', 'bri') if k in state}
    mode = state.get('colormode')
    keys = {'ct': ('ct',), 'xy': ('xy',), 'hs': ('hue', 'sat')}.get(mode, ())
    if not mode:
        keys = ('xy',) if 'xy' in state else ('ct',) if 'ct' in state else ('hue', 'sat')
    result.update({k: state[k] for k in keys if k in state})
    return result



def _replace_resource_path(value, kind, old_id, new_id):
    pattern = re.compile(r'(?<![A-Za-z0-9_-])/' + re.escape(kind) + r'/' + re.escape(str(old_id)) + r'(?=/|$)')
    if isinstance(value, str):
        return pattern.sub('/' + kind + '/' + str(new_id), value)
    if isinstance(value, list):
        return [_replace_resource_path(item, kind, old_id, new_id) for item in value]
    if isinstance(value, dict):
        return {key: _replace_resource_path(item, kind, old_id, new_id) for key, item in value.items()}
    return value


def _has_resource_path(value, kind, rid):
    pattern = re.compile(r'(?<![A-Za-z0-9_-])/' + re.escape(kind) + r'/' + re.escape(str(rid)) + r'(?=/|$)')
    if isinstance(value, str):
        return bool(pattern.search(value))
    if isinstance(value, list):
        return any(_has_resource_path(item, kind, rid) for item in value)
    if isinstance(value, dict):
        return any(_has_resource_path(item, kind, rid) for item in value.values())
    return False


def _light_state_for_replacement(state, target):
    state = state if isinstance(state, dict) else {}
    target_state = target.get('state', {})
    control = target.get('capabilities', {}).get('control', {})
    requested = light_state(state)
    compatible, omitted = {}, []
    for key, value in requested.items():
        if key == 'on':
            compatible[key] = value
        elif key == 'bri':
            if 'bri' in target_state or 'bri' in control or 'mindimlevel' in control:
                compatible[key] = value
            else:
                omitted.append('brillo')
        elif key == 'ct':
            if 'ct' in control or 'ct' in target_state or 'ct' in str(target.get('type', '')).lower():
                compatible[key] = value
            else:
                omitted.append('temperatura de color')
        elif key in ('xy', 'hue', 'sat'):
            light_type = str(target.get('type', '')).lower()
            if control.get('colorgamut') or control.get('colorgamuttype') or 'color' in light_type:
                compatible[key] = value
            else:
                omitted.append('color')
    if state.get('effect') not in (None, 'none'):
        omitted.append('efecto de luz')
    omitted.extend(sorted(set(state) - {'on', 'bri', 'ct', 'xy', 'hue', 'sat',
                                        'colormode', 'reachable', 'alert', 'effect'}))
    if state.get('alert') not in (None, 'none'):
        omitted.append('aviso temporal')
    return compatible, sorted(set(omitted))


def plan_device_replacement(snapshot, kind, old_id, new_id):
    """Build a fail-closed, previewable replacement plan for paired Hue v1 resources."""
    data = validate_snapshot(snapshot)
    old_id, new_id = str(old_id), str(new_id)
    if kind not in ('lights', 'sensors'):
        raise HueError('La sustitución solo admite luces y sensores emparejados.')
    old, new = data[kind].get(old_id), data[kind].get(new_id)
    if not old or not new or old_id == new_id:
        raise HueError('El dispositivo de origen o destino ya no existe.')

    blockers, omissions, updates, changes = [], [], [], []
    old_name = old.get('name')
    if not isinstance(old_name, str) or not old_name.strip() or len(old_name) > 32:
        blockers.append('El nombre del dispositivo anterior está vacío o supera los 32 caracteres.')
    if kind == 'lights' and old.get('type') != new.get('type'):
        omissions.append('Los tipos Hue de las luces no coinciden; solo se copiarán propiedades compatibles.')
    elif kind == 'sensors' and (not old.get('type') or not new.get('type') or old.get('type') != new.get('type')):
        blockers.append('El tipo Hue de los sensores no coincide o no está disponible.')
    if kind == 'sensors' and (not old.get('modelid') or not new.get('modelid') or old.get('modelid') != new.get('modelid')):
        blockers.append('Los sensores no tienen el mismo modelo verificable; no se puede garantizar que sus eventos y ajustes sean equivalentes.')

    def add(resource_kind, rid, path, body, description):
        updates.append({'kind': resource_kind, 'id': str(rid), 'method': 'PUT', 'path': path,
                        'body': body, 'description': description})
        changes.append(description)

    display_name = old_name if isinstance(old_name, str) else ''
    add(kind, new_id, f'/{kind}/{new_id}', {'name': display_name},
        f'Copiar el nombre «{display_name}» al dispositivo nuevo')
    if kind == 'lights':
        current, skipped = _light_state_for_replacement(old.get('state', {}), new)
        if skipped:
            omissions.append('Estado actual: se omiten ' + ', '.join(skipped) + ' no compatible(s).')
        if current:
            add('lights', new_id, f'/lights/{new_id}/state', current,
                'Copiar al dispositivo nuevo el estado actual compatible')
        old_config = old.get('config', {})
        new_config = new.get('config', {})
        if 'startup' in old_config and 'startup' not in new_config:
            omissions.append('La luz nueva no expone los ajustes de encendido; se omiten.')
        elif 'startup' in old_config:
            add('lights', new_id, f'/lights/{new_id}/config', {'startup': old_config['startup']},
                'Copiar los ajustes de encendido compatibles')
    else:
        config = old.get('config', {})
        target_config = new.get('config', {})
        transferable_keys = ('on', 'ledindication', 'sensitivity')
        missing_config = [key for key in transferable_keys if key in config and key not in target_config]
        if missing_config:
            omissions.append('El sensor nuevo no expone estos ajustes; se omiten: ' + ', '.join(missing_config) + '.')
        transferable = {key: config[key] for key in transferable_keys
                        if key in config and key in target_config}
        if transferable:
            add('sensors', new_id, f'/sensors/{new_id}/config', transferable,
                'Copiar los ajustes compatibles del sensor')

    for rid, group in data.get('groups', {}).items():
        body = {}
        for field in ('lights', 'sensors'):
            members = group.get(field)
            if isinstance(members, list) and old_id in [str(item) for item in members] and kind == ('lights' if field == 'lights' else 'sensors'):
                replacement_members = []
                for item in members:
                    value = new_id if str(item) == old_id else item
                    if str(value) not in [str(existing) for existing in replacement_members]:
                        replacement_members.append(value)
                body[field] = replacement_members
        if body:
            add('groups', rid, f'/groups/{rid}', body,
                f'Actualizar el dispositivo en el espacio «{group.get("name", rid)}»')

    if kind == 'lights':
        for rid, scene in data.get('scenes', {}).items():
            states = scene.get('lightstates')
            lights = scene.get('lights')
            has_state = isinstance(states, dict) and old_id in states
            has_member = isinstance(lights, list) and old_id in [str(item) for item in lights]
            if not (has_state or has_member):
                continue
            if not isinstance(states, dict) or not isinstance(lights, list) or not has_state or not has_member:
                blockers.append(f'La escena «{scene.get("name", rid)}» tiene referencias incompletas a la luz; no se puede sustituir con seguridad.')
                continue
            replacement_state, skipped = _light_state_for_replacement(states[old_id], new)
            if skipped:
                omissions.append(f'Escena «{scene.get("name", rid)}»: se omiten ' + ', '.join(skipped) + ' no compatible(s).')
            if not replacement_state:
                blockers.append(f'Escena «{scene.get("name", rid)}»: no queda ningún ajuste compatible para la luz nueva.')
                continue
            add('scenes', rid, f'/scenes/{rid}/lightstates/{new_id}', replacement_state,
                f'Copiar el estado compatible de la luz en la escena «{scene.get("name", rid)}»')
            new_lights = []
            for light_id in lights:
                value = new_id if str(light_id) == old_id else light_id
                if str(value) not in [str(existing) for existing in new_lights]:
                    new_lights.append(value)
            add('scenes', rid, f'/scenes/{rid}', {'lights': new_lights},
                f'Cambiar la luz asociada a la escena «{scene.get("name", rid)}»')

    def filter_direct_light_actions(value, label):
        if isinstance(value, dict):
            address = value.get('address')
            if kind == 'lights' and isinstance(address, str) and _has_resource_path(address, 'lights', old_id):
                body = value.get('body')
                if isinstance(body, dict):
                    compatible, skipped = _light_state_for_replacement(body, new)
                    if skipped:
                        omissions.append(f'{label}: se omiten ' + ', '.join(skipped) + ' no compatible(s).')
                    if not compatible:
                        blockers.append(f'{label}: no queda ninguna propiedad compatible para actualizar la acción.')
                    else:
                        value = {**value, 'body': compatible}
            return {key: filter_direct_light_actions(child, label) if key != 'body' else child
                    for key, child in value.items()}
        elif isinstance(value, list):
            return [filter_direct_light_actions(child, label) for child in value]
        return value

    path_kind = kind
    for rid, rule in data.get('rules', {}).items():
        body = {}
        for field in ('conditions', 'actions'):
            if field in rule:
                source_value = filter_direct_light_actions(rule[field], f'Automatización «{rule.get("name", rid)}»') if field == 'actions' else rule[field]
                replaced = _replace_resource_path(source_value, path_kind, old_id, new_id)
                if replaced != rule[field]:
                    body[field] = replaced
        if body:
            add('rules', rid, f'/rules/{rid}', body,
                f'Actualizar referencias en la automatización «{rule.get("name", rid)}»')
    for rid, schedule in data.get('schedules', {}).items():
        command = schedule.get('command')
        if command is not None:
            filtered_command = filter_direct_light_actions(command, f'Horario «{schedule.get("name", rid)}»')
            replaced = _replace_resource_path(filtered_command, path_kind, old_id, new_id)
            if replaced != command:
                add('schedules', rid, f'/schedules/{rid}', {'command': replaced},
                    f'Actualizar referencias en el horario «{schedule.get("name", rid)}»')
    for rid, link in data.get('resourcelinks', {}).items():
        links = link.get('links')
        if links is not None:
            replaced = _replace_resource_path(links, path_kind, old_id, new_id)
            if replaced != links:
                add('resourcelinks', rid, f'/resourcelinks/{rid}', {'links': replaced},
                    f'Actualizar referencias en el enlace «{link.get("name", rid)}»')

    known_reference_fields = {
        'groups': ('lights', 'sensors'), 'scenes': ('lights', 'lightstates'),
        'rules': ('conditions', 'actions'), 'schedules': ('command',),
        'resourcelinks': ('links',),
    }
    for collection, resources in data.items():
        if not isinstance(resources, dict):
            continue
        for rid, resource in resources.items():
            if collection == kind and str(rid) == old_id:
                continue
            if not isinstance(resource, dict):
                continue
            remainder = copy.deepcopy(resource)
            for field in known_reference_fields.get(collection, ()):
                remainder.pop(field, None)
            if _has_resource_path(remainder, path_kind, old_id):
                blockers.append(f'Hay una referencia no reconocida en {collection} («{resource.get("name", rid)}»); no se cambiará el dispositivo.')

    plan = {'kind': kind, 'old_id': old_id, 'new_id': new_id,
            'old_name': old.get('name', old_id), 'new_name': new.get('name', new_id),
            'updates': updates, 'changes': changes, 'blockers': blockers, 'omissions': omissions}
    plan['eligible'] = not blockers
    return plan

def plan_restore(source, target):
    """Match hardware by uniqueid; never assume numeric IDs survive migration."""
    source, target = validate_snapshot(source), validate_snapshot(target)
    operations, skipped = [], []
    light_map, group_map = {}, {}
    same = bool(source['config'].get('bridgeid')) and source['config'].get('bridgeid') == target['config'].get('bridgeid')

    def skip(kind, rid, reason):
        skipped.append({'kind': kind, 'id': rid, 'name': source.get(kind, {}).get(rid, {}).get('name', rid), 'reason': reason})

    def op(kind, rid, method, path, body):
        operations.append({'kind': kind, 'id': rid, 'name': source[kind][rid].get('name', rid),
                           'method': method, 'path': path, 'body': body})

    for kind in ('lights', 'sensors'):
        for rid, item in source.get(kind, {}).items():
            matches = [tid for tid, t in target.get(kind, {}).items()
                       if item.get('uniqueid') and item.get('uniqueid') == t.get('uniqueid')]
            if len(matches) != 1:
                skip(kind, rid, 'Sin coincidencia física única. Empareja el dispositivo en el bridge destino.')
                continue
            tid = matches[0]
            if kind == 'lights':
                light_map[rid] = tid
            if item.get('name'):
                op(kind, rid, 'PUT', f'/{kind}/{tid}', {'name': item['name']})
            if kind == 'lights':
                state = light_state(item.get('state', {}))
                if state:
                    op(kind, rid, 'PUT', f'/lights/{tid}/state', state)
            else:
                config = {k: item['config'][k] for k in ('on', 'ledindication', 'sensitivity', 'usertest') if k in item.get('config', {})}
                if config:
                    op(kind, rid, 'PUT', f'/sensors/{tid}/config', config)

    for rid, item in source.get('groups', {}).items():
        if item.get('type') not in ('Room', 'Zone', 'LightGroup'):
            skip('groups', rid, 'Grupo especial/Entertainment: configuración manual necesaria.')
            continue
        if any(lid not in light_map for lid in item.get('lights', [])) or item.get('sensors'):
            skip('groups', rid, 'Hay luces sin correspondencia o sensores asociados; no se restaura parcialmente.')
            continue
        matches = [tid for tid, t in target.get('groups', {}).items()
                   if t.get('type') == item.get('type') and t.get('name') == item.get('name')]
        if same and rid in target.get('groups', {}) and target['groups'][rid].get('type') == item.get('type'):
            matches = [rid]
        if len(matches) > 1:
            skip('groups', rid, 'Nombre duplicado en destino: coincidencia ambigua.')
            continue
        payload = {'name': item.get('name', 'Grupo'), 'lights': [light_map[lid] for lid in item.get('lights', [])]}
        if item.get('type') in ('Room', 'Zone') and 'class' in item:
            payload['class'] = item['class']
        if matches:
            group_map[rid] = matches[0]
            op('groups', rid, 'PUT', '/groups/' + matches[0], payload)
        else:
            group_map[rid] = '@group:' + rid
            op('groups', rid, 'POST', '/groups', {**payload, 'type': item['type']})

    for rid, item in source.get('scenes', {}).items():
        states = item.get('lightstates')
        lights = item.get('lights', list(states or {}))
        if not states or any(lid not in light_map for lid in set(lights) | set(states)):
            skip('scenes', rid, 'Faltan estados de luz o dispositivos. Crea una copia completa desde la aplicación.')
            continue
        payload = {'name': item.get('name', 'Escena'), 'recycle': False,
                   'lightstates': {light_map[lid]: light_state(state) for lid, state in states.items()}}
        if item.get('type') == 'GroupScene':
            if item.get('group') not in group_map:
                skip('scenes', rid, 'No se puede resolver el grupo de la escena.')
                continue
            payload.update(type='GroupScene', group=group_map[item['group']])
        else:
            payload.update(type='LightScene', lights=[light_map[lid] for lid in lights])
        # New scenes avoid overwriting locked scenes or scenes owned by other apps.
        op('scenes', rid, 'POST', '/scenes', payload)

    for kind in ('schedules', 'rules', 'resourcelinks'):
        for rid in source.get(kind, {}):
            skip(kind, rid, 'Incluido en la copia; requiere revisar referencias y credenciales manualmente.')
    return {'operations': operations, 'skipped': skipped, 'same_bridge': same,
            'notes': ['No elimina recursos existentes. Las escenas se crean como copias nuevas.',
                      'Restaura nombres, estados de luces, ajustes básicos de sensores y grupos compatibles.',
                      'No restaura emparejamientos Zigbee, usuarios, red, integraciones ni automatizaciones.',
                      'La API no es transaccional: un error detiene el proceso; puede haber cambios parciales.']}
