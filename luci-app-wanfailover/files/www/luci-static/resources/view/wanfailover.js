'use strict';
'require view';
'require form';
'require fs';
'require poll';
'require tools.widgets as widgets';

var STATUS_FILE = '/var/run/wanfailover/status';

var stateLabel = {
	up:      [ 'Nyala',       '#2e7d32' ],
	down:    [ 'Gagal ping',  '#c62828' ],
	offline: [ 'Terputus',    '#757575' ]
};

function renderStatus(text) {
	var lines = (text || '').trim().split(/\n/),
	    rows = [], ts = 0;

	lines.forEach(function(l) {
		var f = l.trim().split(/\s+/);
		if (f[0] === 'time') ts = +f[1];
		else if (f[0] === 'wan' && f.length >= 7) rows.push(f);
	});

	if (!rows.length)
		return E('em', {}, _('Layanan tidak berjalan atau belum ada WAN terdeteksi.'));

	var age = ts ? Math.max(0, Math.floor(Date.now() / 1000) - ts) : null;

	var table = E('table', { 'class': 'table' }, [
		E('tr', { 'class': 'tr table-titles' }, [
			E('th', { 'class': 'th' }, _('Interface')),
			E('th', { 'class': 'th' }, _('Port')),
			E('th', { 'class': 'th' }, _('Gateway')),
			E('th', { 'class': 'th' }, _('Metric')),
			E('th', { 'class': 'th' }, _('Status')),
			E('th', { 'class': 'th' }, _('Dipakai'))
		])
	]);

	rows.forEach(function(f) {
		var st = stateLabel[f[5]] || [ f[5], '#000' ];
		table.appendChild(E('tr', { 'class': 'tr' }, [
			E('td', { 'class': 'td' }, E('strong', {}, f[1])),
			E('td', { 'class': 'td' }, f[2]),
			E('td', { 'class': 'td' }, f[3]),
			E('td', { 'class': 'td' }, f[4]),
			E('td', { 'class': 'td' }, E('span', { 'style': 'color:' + st[1] + ';font-weight:bold' }, st[0])),
			E('td', { 'class': 'td' }, f[6] === '1'
				? E('span', { 'class': 'label', 'style': 'background:#2e7d32;color:#fff;padding:2px 8px;border-radius:3px' }, _('WAN UTAMA'))
				: '-')
		]));
	});

	return E('div', {}, [
		table,
		E('p', { 'style': 'font-size:90%;opacity:.7' },
			age !== null ? _('Diperbarui %d detik lalu').format(age) : '')
	]);
}

return view.extend({
	render: function() {
		var m, s, o;

		m = new form.Map('wanfailover', _('WAN Failover'),
			_('Failover sederhana (bukan load balancing). Setiap WAN dipantau dengan ping lewat port masing-masing. ' +
			  'Yang dipakai hanya WAN dengan metric terkecil yang masih nyala. WAN yang gagal ping dinonaktifkan dari jalur internet, ' +
			  'tapi tetap dipantau; jika pulih dan prioritasnya lebih tinggi, otomatis jadi WAN utama lagi.'));

		s = m.section(form.NamedSection, 'global', 'global', _('Pengaturan'));
		s.addremove = false;

		o = s.option(form.Flag, 'enabled', _('Aktifkan'));
		o.rmempty = false;
		o.default = '1';

		o = s.option(form.DynamicList, 'targets', _('Target ping'),
			_('WAN dianggap nyala jika minimal satu target membalas.'));
		o.datatype = 'ip4addr';
		o.placeholder = '8.8.8.8';

		o = s.option(form.Value, 'interval', _('Interval cek (detik)'));
		o.datatype = 'range(1,3600)';
		o.placeholder = '5';

		o = s.option(form.Value, 'timeout', _('Timeout ping (detik)'));
		o.datatype = 'range(1,30)';
		o.placeholder = '2';

		o = s.option(form.Value, 'fail_count', _('Gagal berturut-turut sebelum dimatikan'));
		o.datatype = 'range(1,100)';
		o.placeholder = '3';

		o = s.option(form.Value, 'up_count', _('Berhasil berturut-turut sebelum dipakai lagi'));
		o.datatype = 'range(1,100)';
		o.placeholder = '5';

		o = s.option(form.Flag, 'auto_detect', _('Deteksi WAN otomatis'),
			_('Pantau semua interface yang ada di zona firewall WAN. Metric diambil dari pengaturan interface, ' +
			  'atau otomatis 10, 20, 30, … sesuai urutan.'));
		o.default = '1';

		o = s.option(form.Flag, 'flush_conntrack', _('Reset koneksi saat pindah WAN'),
			_('Koneksi lama diputus agar langsung lewat WAN yang baru.'));
		o.default = '1';

		s = m.section(form.TableSection, 'wan', _('WAN manual / prioritas'),
			_('Opsional. Tentukan sendiri metric tiap WAN (makin kecil = makin utama). ' +
			  'Pengaturan di sini menang atas deteksi otomatis. Matikan centang untuk mengecualikan WAN tertentu.'));
		s.anonymous = true;
		s.addremove = true;
		s.sortable = true;

		o = s.option(form.Flag, 'enabled', _('Aktif'));
		o.default = '1';
		o.rmempty = false;

		o = s.option(widgets.NetworkSelect, 'interface', _('Interface'));
		o.nocreate = true;
		o.rmempty = false;

		o = s.option(form.Value, 'metric', _('Metric'));
		o.datatype = 'uinteger';
		o.placeholder = '10';

		return m.render().then(function(formEl) {
			var box = E('div', {}, E('em', {}, _('Memuat status…')));

			poll.add(function() {
				return L.resolveDefault(fs.read(STATUS_FILE), '').then(function(txt) {
					box.replaceChildren(renderStatus(txt));
				});
			}, 5);

			return E([], [
				E('div', { 'class': 'cbi-section' }, [ E('h3', {}, _('Status WAN')), box ]),
				formEl
			]);
		});
	}
});
