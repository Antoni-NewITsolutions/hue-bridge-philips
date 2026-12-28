import copy
import io
import json
from pathlib import Path
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from unittest.mock import patch

from hue_studio.bridge import Bridge, HueError, clean, plan_device_replacement, plan_restore, validate_snapshot
from hue_studio.server import Handler, Studio, ThreadingHTTPServer


def snapshot(bridge='A', light_id='1'):
    return {'config': {'bridgeid': bridge, 'name': 'Casa'},
            'lights': {light_id: {'name': 'Lámpara', 'uniqueid': 'hardware-1', 'state':
                        {'on': True, 'bri': 150, 'colormode': 'ct', 'ct': 300, 'xy': [.2, .3], 'reachable': True}}},
            'groups': {'2': {'name': 'Salón', 'type': 'Room', 'class': 'Living room', 'lights': [light_id]}},
            'scenes': {'scene1': {'name': 'Lectura', 'type': 'GroupScene', 'group': '2',
                       'lights': [light_id], 'lightstates': {light_id: {'on': True, 'bri': 120}}}},
            'sensors': {}, 'rules': {}, 'schedules': {}, 'resourcelinks': {}}


class FakeBridge:
    host = '192.168.1.2'

    def __init__(self, data, fail=False):
        self.data, self.calls, self.fail = data, [], fail

    def snapshot(self, detailed=False):
        return copy.deepcopy(self.data)

    def request(self, method, path, body):
        self.calls.append((method, path, body))
        if self.fail:
            raise HueError('fallo simulado')
        return [{'success': {'id': '99'}}]


class RestoreTests(unittest.TestCase):
    def test_replacement_copies_common_light_settings_and_skips_unsupported_scene_color(self):
        value = snapshot('A', '1')
        value['lights']['1']['type'] = 'Extended color light'
        value['lights']['1']['state'].update({'ct': 300, 'colormode': 'ct'})
        value['lights']['2'] = {'name': 'White lamp', 'type': 'Dimmable light',
                                'state': {'on': False, 'bri': 80, 'reachable': True},
                                'capabilities': {'control': {}}}
        value['scenes']['scene1']['lightstates']['1'].update({'ct': 280, 'colormode': 'ct'})
        plan = plan_device_replacement(value, 'lights', '1', '2')
        self.assertTrue(plan['eligible'])
        self.assertEqual(plan['blockers'], [])
        self.assertTrue(any('tipos Hue' in item for item in plan['omissions']))
        self.assertTrue(any('temperatura de color' in item for item in plan['omissions']))
        current = next(item for item in plan['updates'] if item['path'] == '/lights/2/state')
        self.assertEqual(current['body'], {'on': True, 'bri': 150})
        scene_state = next(item for item in plan['updates'] if item['path'] == '/scenes/scene1/lightstates/2')
        self.assertEqual(scene_state['body'], {'on': True, 'bri': 120})
        membership = next(item for item in plan['updates'] if item['path'] == '/scenes/scene1')
        self.assertEqual(membership['body']['lights'], ['2'])

    def test_replacement_filters_unsupported_fields_from_direct_automation_action(self):
        value = snapshot('A', '1')
        value['lights']['1']['type'] = 'Extended color light'
        value['lights']['2'] = {'name': 'White lamp', 'type': 'Dimmable light',
                                'state': {'on': False, 'bri': 80}, 'capabilities': {'control': {}}}
        value['rules']['4'] = {'name': 'Automation', 'actions': [
            {'address': '/api/example/lights/1/state', 'method': 'PUT',
             'body': {'on': True, 'bri': 90, 'ct': 300}}]}
        plan = plan_device_replacement(value, 'lights', '1', '2')
        self.assertTrue(plan['eligible'])
        action_update = next(item for item in plan['updates'] if item['path'] == '/rules/4')
        action = action_update['body']['actions'][0]
        self.assertIn('/lights/2/state', action['address'])
        self.assertEqual(action['body'], {'on': True, 'bri': 90})

    def test_api_v2_probe_uses_read_only_authenticated_resource_endpoint(self):
        bridge = Bridge('192.168.1.2', 'private-key')
        response = io.BytesIO(json.dumps({'data': [{'id': 'bridge-id'}], 'errors': []}).encode())
        with patch.object(bridge.opener, 'open', return_value=response) as open_request:
            result = bridge.api_v2_status()
        self.assertEqual(result, {'available': True, 'status': 'available'})
        request = open_request.call_args.args[0]
        self.assertEqual(request.method, 'GET')
        self.assertTrue(request.full_url.endswith('/clip/v2/resource/bridge'))
        self.assertEqual(request.get_header('Hue-application-key'), 'private-key')

    def test_api_v2_probe_skips_http_legacy_bridges(self):
        bridge = Bridge('192.168.1.2', 'private-key', legacy=True)
        with patch.object(bridge.opener, 'open') as open_request:
            result = bridge.api_v2_status()
        self.assertEqual(result, {'available': False, 'status': 'https_required'})
        open_request.assert_not_called()

    def test_transport_detects_errors_inside_http_success(self):
        bridge = Bridge('192.168.1.2', 'private-key')
        response = io.BytesIO(json.dumps([{'success': {'/lights/1/name': 'Luz'}},
                                         {'error': {'type': 7, 'description': 'invalid value'}}]).encode())
        with patch.object(bridge.opener, 'open', return_value=response):
            with self.assertRaisesRegex(HueError, 'invalid value'):
                bridge.request('PUT', '/lights/1', {'name': 'Luz'})

    def test_backup_fetches_individual_scene_states(self):
        bridge = Bridge('192.168.1.2', 'private-key')
        collection = snapshot()
        scene = collection['scenes']['scene1'].copy()
        del collection['scenes']['scene1']['lightstates']
        with patch.object(bridge, 'request', side_effect=[collection, scene]) as request:
            result = bridge.snapshot(detailed=True)
        self.assertIn('lightstates', result['scenes']['scene1'])
        self.assertEqual(request.call_args.args, ('GET', '/scenes/scene1'))

    def test_remaps_physical_lights_and_new_groups(self):
        source, target = snapshot(), snapshot('B', '77')
        target['groups'] = {}
        plan = plan_restore(source, target)
        state = next(o for o in plan['operations'] if o['path'].endswith('/state'))
        self.assertEqual(state['path'], '/lights/77/state')
        self.assertEqual(state['body'], {'on': True, 'bri': 150, 'ct': 300})
        group = next(o for o in plan['operations'] if o['kind'] == 'groups')
        self.assertEqual(group['body']['lights'], ['77'])
        scene = next(o for o in plan['operations'] if o['kind'] == 'scenes')
        self.assertEqual(scene['body']['group'], '@group:2')
        self.assertEqual(list(scene['body']['lightstates']), ['77'])

    def test_missing_physical_device_never_matches_numeric_id(self):
        target = snapshot('B')
        target['lights']['1']['uniqueid'] = 'other-hardware'
        plan = plan_restore(snapshot(), target)
        self.assertEqual(plan['operations'], [])
        self.assertEqual(len(plan['skipped']), 3)

    def test_incomplete_scenes_skipped(self):
        source = snapshot()
        del source['scenes']['scene1']['lightstates']
        plan = plan_restore(source, snapshot())
        self.assertFalse(any(o['kind'] == 'scenes' for o in plan['operations']))
        self.assertEqual(plan['skipped'][0]['kind'], 'scenes')

    def test_ambiguous_groups_not_overwritten(self):
        target = snapshot('B')
        target['groups']['3'] = copy.deepcopy(target['groups']['2'])
        plan = plan_restore(snapshot(), target)
        self.assertFalse(any(o['kind'] in ('groups', 'scenes') for o in plan['operations']))

    def test_secrets_removed_and_original_unchanged(self):
        value = snapshot()
        value['config']['whitelist'] = {'secret': {'name': 'app'}}
        value['rules']['1'] = {'actions': [{'address': '/api/my-secret/lights/1/state'}]}
        cleaned = clean(value)
        self.assertNotIn('whitelist', cleaned['config'])
        self.assertIn('whitelist', value['config'])
        self.assertNotIn('my-secret', json.dumps(cleaned))

    def test_bad_backup_and_host_rejected(self):
        for value in ([], {}, {'lights': [], 'config': {}}):
            with self.assertRaises(HueError):
                validate_snapshot(value)
        for host in ('example.com', '127.0.0.1', '8.8.8.8', '192.168.1.1/api', '169.254.169.254'):
            with self.assertRaises(HueError):
                Bridge(host)


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.studio = Studio(self.root, self.root / 'missing.json')
        target = snapshot('B', '77')
        target['groups'] = {}
        self.studio.bridge = FakeBridge(target)
        self.studio.data = target
        self.file = self.studio.act('/api/import', {'backup': snapshot()})['file']

    def tearDown(self):
        self.temp.cleanup()

    def test_resource_delete_backup_choices(self):
        for kind, rid in [('lights', '77'), ('scenes', 'scene1')]:
            for option in ({'backup': False}, {'backup': True}, {}):
                with self.subTest(kind=kind, option=option), patch.object(self.studio, 'backup') as backup, patch.object(self.studio.bridge, 'request') as request:
                    self.studio.act('/api/resource', {'kind': kind, 'id': rid, 'method': 'DELETE', **option})
                    self.assertEqual(backup.call_count, int(option.get('backup', True)))
                    request.assert_called_once_with('DELETE', f'/{kind}/{rid}', None)

    def test_failed_requested_backup_prevents_deletion(self):
        with patch.object(self.studio, 'backup', side_effect=HueError('Error de copia')), patch.object(self.studio.bridge, 'request') as request:
            with self.assertRaises(HueError):
                self.studio.act('/api/resource', {'kind': 'lights', 'id': '77', 'method': 'DELETE', 'backup': True})
            request.assert_not_called()

    def test_scene_membership_and_saved_brightness(self):
        bridge = self.studio.bridge
        current = {'type': 'LightScene', 'lights': ['old'], 'lightstates': {}}
        confirmed = {'lights': ['77'], 'lightstates': {'77': {'bri': 80}}}
        with patch.object(bridge, 'request', side_effect=[current, [], [], confirmed]) as request:
            result = self.studio.act('/api/scene-members', {'id': 'scene1', 'bridge': 'B',
                'previous': ['old'], 'lights': ['77'], 'copy': False, 'states': {'77': {'bri': 80}}})
        self.assertEqual(result['id'], 'scene1')
        self.assertEqual(request.call_args_list[1].args, ('PUT', '/scenes/scene1', {'lights': ['77']}))
        self.assertEqual(request.call_args_list[2].args, ('PUT', '/scenes/scene1/lightstates/77', {'bri': 80}))

    def test_group_scene_edit_creates_independent_copy(self):
        scene = self.studio.data['scenes']['scene1']
        with patch.object(self.studio.bridge, 'request', side_effect=[
                scene, [{'success': {'id': 'copy'}}], scene]) as request:
            result = self.studio.act('/api/scene-members', {'id': 'scene1', 'bridge': 'B',
                'previous': ['77'], 'lights': ['77'], 'copy': True, 'name': 'Lectura personal'})
        self.assertEqual(result['id'], 'copy')
        method, path, payload = request.call_args_list[1].args
        self.assertEqual((method, path, payload['type']), ('POST', '/scenes', 'LightScene'))
        self.assertEqual(payload['lightstates'], scene['lightstates'])

    def test_preview_does_not_write_restore_backs_up_and_resolves_groups(self):
        plan = self.studio.act('/api/preview', {'file': self.file})
        self.assertEqual(self.studio.bridge.calls, [])
        result = self.studio.act('/api/restore', {'plan_id': plan['plan_id']})
        self.assertIsNone(result['error'])
        self.assertTrue((self.root / 'backups' / result['recovery_backup']).exists())
        scene = self.studio.bridge.calls[-1]
        self.assertEqual(scene[2]['group'], '99')
        with self.assertRaises(HueError):
            self.studio.act('/api/restore', {'plan_id': plan['plan_id']})

    def test_failure_stops_and_keeps_recovery(self):
        plan = self.studio.act('/api/preview', {'file': self.file})
        self.studio.bridge.fail = True
        result = self.studio.act('/api/restore', {'plan_id': plan['plan_id']})
        self.assertEqual(result['completed'], 0)
        self.assertEqual(len(self.studio.bridge.calls), 1)
        self.assertTrue((self.root / 'backups' / result['recovery_backup']).exists())

    def test_backup_failure_prevents_any_restore_write(self):
        plan = self.studio.act('/api/preview', {'file': self.file})
        with patch.object(self.studio, 'backup', side_effect=OSError('disk full')):
            with self.assertRaises(OSError):
                self.studio.act('/api/restore', {'plan_id': plan['plan_id']})
        self.assertEqual(self.studio.bridge.calls, [])

    def test_changed_target_rejects_plan(self):
        plan = self.studio.act('/api/preview', {'file': self.file})
        self.studio.bridge.data['lights']['77']['uniqueid'] = 'replacement'
        with self.assertRaises(HueError):
            self.studio.act('/api/restore', {'plan_id': plan['plan_id']})
        self.assertEqual(self.studio.bridge.calls, [])

    def test_backup_paths_cannot_escape(self):
        with self.assertRaises(HueError):
            self.studio.read_backup('../bridges.json')

    def test_state_exposes_bridge_facts_without_application_key(self):
        data = snapshot('B', '77')
        data['config'].update({'modelid': 'BSB002', 'swversion': '1978293000',
                               'apiversion': '1.78.0', 'zigbeechannel': 25})
        bridge = FakeBridge(data)
        bridge.legacy = False
        self.studio.bridge = bridge
        self.studio.data = data
        self.studio.profiles['192.168.1.2'] = {'key': 'private-key', 'legacy': False, 'name': 'Casa'}
        self.studio.api_v2 = {'available': True, 'status': 'available'}
        result = self.studio.state()
        self.assertEqual(result['bridge']['model_name'], 'Hue Bridge (2.ª generación)')
        self.assertEqual(result['bridge']['bridge_id'], 'B')
        self.assertEqual(result['bridge']['firmware'], '1978293000')
        self.assertEqual(result['bridge']['api_v1'], '1.78.0')
        self.assertEqual(result['bridge']['zigbee_channel'], 25)
        self.assertEqual(result['bridge']['counts']['lights'], 1)
        self.assertTrue(result['bridge']['api_v2']['available'])
        self.assertNotIn('private-key', json.dumps(result))

    def test_device_scan_starts_light_and_sensor_search_and_reports_new_resources(self):
        class SearchBridge(FakeBridge):
            def __init__(self, data):
                super().__init__(data)
                self.legacy = False

            def request(self, method, path, body=None):
                self.calls.append((method, path, body))
                if method == 'POST':
                    return [{'success': {path: 'search started'}}]
                return {'lastscan': '2026-01-01T00:00:00'}

        data = snapshot('B', '77')
        data['lights']['88'] = {'name': 'Lámpara nueva', 'modelid': 'LCA001', 'state': {'on': False}}
        data['sensors']['5'] = {'name': 'Sensor nuevo', 'modelid': 'SML001', 'type': 'ZLLPresence'}
        bridge = SearchBridge(data)
        self.studio.bridge = bridge
        started = self.studio.act('/api/device-scan', {})
        self.assertEqual(started['started'], ['lights', 'sensors'])
        self.assertEqual(bridge.calls[:2], [('POST', '/lights', None), ('POST', '/sensors', None)])
        result = self.studio.device_scan_status()
        self.assertFalse(result['active'])
        self.assertEqual([(item['kind'], item['id']) for item in result['new_devices']],
                         [('lights', '88'), ('sensors', '5')])
        self.assertIn('88', self.studio.data['lights'])
        self.assertIsNone(self.studio.device_scan)

    def test_device_scan_status_keeps_polling_while_bridge_reports_active(self):
        class ActiveBridge(FakeBridge):
            def __init__(self, data):
                super().__init__(data)
                self.legacy = False

            def request(self, method, path, body=None):
                self.calls.append((method, path, body))
                return {'lastscan': 'active'} if path.endswith('/new') else []

        bridge = ActiveBridge(snapshot('B', '77'))
        self.studio.bridge = bridge
        self.studio.start_device_scan()
        result = self.studio.device_scan_status()
        self.assertTrue(result['active'])
        self.assertFalse(result['complete'])
        self.assertNotIn(('GET', '/'), bridge.calls)


class HttpTests(unittest.TestCase):
    def test_device_scan_http_routes_work_with_simulated_bridge(self):
        class SearchBridge:
            host = '192.168.1.2'
            legacy = False

            def __init__(self):
                self.data = snapshot('B', '77')

            def request(self, method, path, body=None):
                if method == 'POST':
                    return [{'success': {path: 'search started'}}]
                return {'lastscan': '2026-01-01T00:00:00'}

            def snapshot(self):
                return copy.deepcopy(self.data)

        with tempfile.TemporaryDirectory() as tmp:
            studio = Studio(Path(tmp), Path(tmp) / 'absent')
            studio.bridge = SearchBridge()
            studio.data = copy.deepcopy(studio.bridge.data)
            server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
            server.studio = studio
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            base = f'http://127.0.0.1:{server.server_port}'
            try:
                with urllib.request.urlopen(base + '/api/state') as response:
                    token = json.load(response)['token']
                start = urllib.request.Request(base + '/api/device-scan', data=b'{}', method='POST',
                                               headers={'X-Hue-Token': token})
                with urllib.request.urlopen(start) as response:
                    result = json.load(response)
                self.assertEqual(result['started'], ['lights', 'sensors'])
                with urllib.request.urlopen(base + '/api/device-scan') as response:
                    result = json.load(response)
                self.assertTrue(result['complete'])
                self.assertEqual(result['new_devices'], [])
            finally:
                server.shutdown()
                server.server_close()
                thread.join()

    def test_local_server_static_readonly_and_csrf(self):
        with tempfile.TemporaryDirectory() as tmp:
            studio = Studio(Path(tmp), Path(tmp) / 'absent')
            server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
            server.studio = studio
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            base = f'http://127.0.0.1:{server.server_port}'
            try:
                with urllib.request.urlopen(base) as response:
                    self.assertIn(b'Hue Studio', response.read())
                with urllib.request.urlopen(base + '/i18n.js') as response:
                    self.assertIn(b'function translate', response.read())
                with urllib.request.urlopen(base + '/bridge-illustration.svg') as response:
                    self.assertIn(b'<svg', response.read())
                for filename, mime, signature in [('bridge-bsb001.jpg', 'image/jpeg', b'\xff\xd8'),
                                                   ('bridge-bsb002.png', 'image/png', b'\x89PNG'),
                                                   ('bridge-bsb003.png', 'image/png', b'\x89PNG')]:
                    with urllib.request.urlopen(base + '/' + filename) as response:
                        self.assertEqual(response.headers.get_content_type(), mime)
                        self.assertTrue(response.read().startswith(signature))
                with urllib.request.urlopen(base + '/api/state') as response:
                    state = json.load(response)
                    self.assertFalse(state['connected'])
                bad = urllib.request.Request(base + '/api/disconnect', data=b'{}', method='POST')
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(bad)
                self.assertEqual(error.exception.code, 403)
                error.exception.close()
                request = urllib.request.Request(base + '/api/backup', data=b'{}', method='POST',
                                                 headers={'X-Hue-Token': state['token']})
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(request)
                self.assertEqual(error.exception.code, 400)
                error.exception.close()
                hostile = urllib.request.Request(base + '/api/state', headers={'Host': 'attacker.example'})
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(hostile)
                self.assertEqual(error.exception.code, 403)
                error.exception.close()
            finally:
                server.shutdown()
                server.server_close()
                thread.join()


if __name__ == '__main__':
    unittest.main()
