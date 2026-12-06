/**
 * Grafik-Sets für „Noten-Flug“ im Terry-Gilliam-/Monty-Python-Paper-Cutout-Comic-Stil.
 * 6 parodistische Genre-Welten:
 *   1. classic   – Antike Säulen, Holzschaukeln & Toga-Zuschauer
 *   2. rock      – Marshall-Amp-Türme, Show-Truss, Bandanas & Pommesgabeln
 *   3. punk      – Kellerclub, Gaffa-PA, bunte Iros & Sicherheitsnadeln
 *   4. synthwave – 80er-Neon-Sonne, Vaporwave-Büsten, Vokuhila & VHS-Tape
 *   5. rave      – 90er-Laserhalle, Bass-Woofer-Turm, Bucket-Hat & Knicklichter
 *   6. goth      – Vollmond-Gruft, Wasserspeier-Kerzen, Toupet-Frisuren & Fledermäuse
 */

export function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

export const NOTE_FLIGHT_THEME_ORDER = Array.of('classic', 'rock', 'punk', 'synthwave', 'rave', 'goth');

export function pickRandomThemeId(excludeIds = null) {
    const excluded = new Set(Array.isArray(excludeIds) ? excludeIds.filter(Boolean) : (excludeIds ? [excludeIds] : []));
    let pool = NOTE_FLIGHT_THEME_ORDER.filter(id => !excluded.has(id));
    if (!pool.length && excluded.size > 1) {
        const last = Array.from(excluded)[0];
        pool = NOTE_FLIGHT_THEME_ORDER.filter(id => id !== last);
    }
    const list = pool.length ? pool : NOTE_FLIGHT_THEME_ORDER;
    return list[Math.floor(Math.random() * list.length)] || 'classic';
}

export const NOTE_FLIGHT_THEMES = {
    classic: {
        id: 'classic',
        emoji: '🏛️',
        name: 'Klassik · Antike',
        dropdownLabel: '🏛️ Klassik (Antike Säulen & Holzschaukeln)',
        description: 'Marmorsäulen, Schaukeln und gut gelaunte Toga-Kritiker.',
        quips: Array.of('Autsch!', 'Schief!', 'Buh!', 'Oh nein!', 'Daneben!'),
        praiseQuips: Array.of('Bravissimo!', 'Meisterhaft!', 'Grandioso!', 'Zugabe!', 'Virtuos!'),
        danceKind: 'waltz',
        speedStyle: { capeColor: '#b91c1c', capeTrim: '#fbbf24', vehicleKind: 'chariot', vehicleColor: '#d4a644', rocketColor: '#b91c1c', shoeColor: '#8b5e34', skateColor: '#eab308' },
        cutoutColor: '#f5eedc',
        inkColor: '#1b1713',
        bgStops: ['#132347', '#0b152c', '#060c1a'],
        backdropKind: 'classic',
        frameKind: 'parchment',
        staffKind: 'gold',
        bottomKind: 'column',
        topKind: 'wood_swing',
        badgePalette: {
            idle: ['#fde68a', '#b7791f', '#fef3c7', '#1b1408'],
            passed: ['#6ee7b7', '#059669', '#d1fae5', '#ffffff'],
            hit: ['#fca5a5', '#b91c1c', '#fee2e2', '#ffffff'],
            glowIdle: ['rgba(16, 185, 129, 0.22)', 'rgba(245, 198, 92, 0.08)']
        },
        hud: { bg: 'rgba(13, 18, 28, 0.84)', border: 'rgba(218, 178, 92, 0.55)', text: '#f0f2f5' },
        particles: { pass: ['#10b981', '#fbbf24'], crash: ['#ef4444', '#f59e0b', '#ffffff'], symbol: '♪' },
        hero: { wingKind: 'feather', wingFill: '#f5eedc', stemColor: '#d4a644', headTop: '#444b57', headBottom: '#111419', headRim: '#d4a644', crownKind: 'none', bowKind: 'cello' },
        archetypes: [
            [
                { x: 54, skin: '#ecc39b', outfit: '#e9dfc7', trim: '#a67b3c', outfitKind: 'toga', beard: true, hair: '#9e9589', hairStyle: 'curly', prop: 'none' },
                { x: 112, skin: '#e4b388', outfit: '#8b5e34', trim: '#c79a4b', outfitKind: 'toga', beard: false, hair: '#4a3525', hairStyle: 'short', prop: 'none' }
            ],
            [
                { x: 54, skin: '#ecc39b', outfit: '#4b6b8a', trim: '#d4b468', outfitKind: 'toga', beard: false, hair: '#69625b', hairStyle: 'short', prop: 'none' },
                { x: 112, skin: '#e6b88e', outfit: '#b64937', trim: '#d9b55d', outfitKind: 'toga', beard: true, hair: '#3b281c', hairStyle: 'short', prop: 'helmet' }
            ],
            [
                { x: 54, skin: '#efd0ad', outfit: '#d8cfb8', trim: '#6f5b3e', outfitKind: 'toga', beard: true, hair: '#c5beb2', hairStyle: 'bald', prop: 'none' },
                { x: 112, skin: '#deb084', outfit: '#5d7a52', trim: '#c9a653', outfitKind: 'toga', beard: false, hair: '#3b2b20', hairStyle: 'curly', prop: 'none' }
            ]
        ]
    },

    rock: {
        id: 'rock',
        emoji: '🎸',
        name: 'Rock · Stadium',
        dropdownLabel: '🎸 Rock (Marshall-Türme, Spotlights & Pommesgabel)',
        description: 'Aufgedrehte Amp-Türme, Show-Truss und Headbanger mit Bandana.',
        quips: Array.of('Zu leise!', 'Playback!', 'Mehr Gain!', 'Falscher Riff!', 'Buh!!'),
        praiseQuips: Array.of('Rock on!', 'Legendär!', 'Voll auf 11!', 'Mega Riff!', 'Zugabe!!'),
        danceKind: 'headbang',
        speedStyle: { capeColor: '#dc2626', capeTrim: '#facc15', vehicleKind: 'chopper', vehicleColor: '#ef4444', rocketColor: '#f97316', shoeColor: '#dc2626', skateColor: '#f97316' },
        cutoutColor: '#fff6e0',
        inkColor: '#171110',
        bgStops: ['#3b0d14', '#1b0b18', '#09070d'],
        backdropKind: 'spotlights',
        frameKind: 'backstage_pass',
        staffKind: 'chrome_strings',
        bottomKind: 'amp_stack',
        topKind: 'rock_truss',
        badgePalette: {
            idle: ['#fdba74', '#c2410c', '#ffedd5', '#1c0d04'],
            passed: ['#fde047', '#ca8a04', '#fef9c3', '#1c1404'],
            hit: ['#fca5a5', '#991b1b', '#fee2e2', '#ffffff'],
            glowIdle: ['rgba(249, 115, 22, 0.24)', 'rgba(250, 204, 21, 0.10)']
        },
        hud: { bg: 'rgba(24, 10, 14, 0.88)', border: 'rgba(249, 115, 22, 0.65)', text: '#fff7ed' },
        particles: { pass: ['#f97316', '#fde047'], crash: ['#ef4444', '#f97316', '#fde047'], symbol: '⚡' },
        hero: { wingKind: 'lightning', wingFill: '#facc15', stemColor: '#ef4444', headTop: '#52525b', headBottom: '#18181b', headRim: '#f97316', crownKind: 'headband', bowKind: 'electric_guitar' },
        archetypes: [
            [
                { x: 54, skin: '#ebc098', outfit: '#1c1917', trim: '#dc2626', outfitKind: 'jacket', beard: true, hair: '#29201b', hairStyle: 'long_rock', prop: 'bandana' },
                { x: 112, skin: '#e2ae84', outfit: '#27272a', trim: '#d4d4d8', outfitKind: 'jacket', beard: false, hair: '#a16207', hairStyle: 'long_rock', prop: 'shades' }
            ],
            [
                { x: 54, skin: '#f0cbb0', outfit: '#3f1d2b', trim: '#f59e0b', outfitKind: 'jacket', beard: true, hair: '#52525b', hairStyle: 'bald', prop: 'bandana' },
                { x: 112, skin: '#ddb084', outfit: '#1e1b4b', trim: '#e5e7eb', outfitKind: 'jacket', beard: false, hair: '#18181b', hairStyle: 'big_hair', prop: 'horns' }
            ],
            [
                { x: 54, skin: '#e8bc96', outfit: '#451a03', trim: '#fbbf24', outfitKind: 'jacket', beard: true, hair: '#78350f', hairStyle: 'long_rock', prop: 'shades' },
                { x: 112, skin: '#ecc39b', outfit: '#18181b', trim: '#ef4444', outfitKind: 'jacket', beard: false, hair: '#d97706', hairStyle: 'curly', prop: 'bandana' }
            ]
        ]
    },

    punk: {
        id: 'punk',
        emoji: '🧷',
        name: 'Punk · Kellerclub',
        dropdownLabel: '🧷 Punk (Bunte Iros, Gaffa-Tape & Sicherheitsnadeln)',
        description: 'Gaffa-verklebte Boxen, Skateboard-Schaukel & Punks mit Riesen-Iro.',
        quips: Array.of('Kommerz!', 'Ausverkauf!', 'Anarchie!', 'Schief, ey!', 'Pfui!'),
        praiseQuips: Array.of('Anarchie!!', 'Fett, ey!', 'Pogo-Time!', 'Kein Kommerz!', 'Mega!!'),
        danceKind: 'pogo',
        speedStyle: { capeColor: '#ec4899', capeTrim: '#a3e635', vehicleKind: 'punk_scooter', vehicleColor: '#a3e635', rocketColor: '#ec4899', shoeColor: '#18181b', skateColor: '#ec4899' },
        cutoutColor: '#faf4d8',
        inkColor: '#111111',
        bgStops: ['#1b2b1e', '#141918', '#090b0a'],
        backdropKind: 'brick_graffiti',
        frameKind: 'tape_zine',
        staffKind: 'barbed_tape',
        bottomKind: 'punk_speakers',
        topKind: 'punk_skate',
        badgePalette: {
            idle: ['#bef264', '#4d7c0f', '#ecfccb', '#0f1a05'],
            passed: ['#f472b6', '#be185d', '#fce7f3', '#ffffff'],
            hit: ['#fb7185', '#be123c', '#ffe4e6', '#ffffff'],
            glowIdle: ['rgba(163, 230, 53, 0.22)', 'rgba(244, 114, 182, 0.12)']
        },
        hud: { bg: 'rgba(15, 19, 16, 0.90)', border: 'rgba(163, 230, 53, 0.72)', text: '#f7fee7' },
        particles: { pass: ['#a3e635', '#f472b6'], crash: ['#ef4444', '#a3e635', '#ffffff'], symbol: '★' },
        hero: { wingKind: 'safetypin', wingFill: '#e5e7eb', stemColor: '#ec4899', headTop: '#3f3f46', headBottom: '#111111', headRim: '#a3e635', crownKind: 'mohawk', bowKind: 'spiked_bat' },
        archetypes: [
            [
                { x: 54, skin: '#ecc8a8', outfit: '#18181b', trim: '#ec4899', outfitKind: 'plaid', beard: false, hair: '#ec4899', hairStyle: 'mohawk', prop: 'piercing' },
                { x: 112, skin: '#e6b892', outfit: '#991b1b', trim: '#f8fafc', outfitKind: 'plaid', beard: false, hair: '#84cc16', hairStyle: 'spikes', prop: 'none' }
            ],
            [
                { x: 54, skin: '#f2d3b5', outfit: '#27272a', trim: '#a3e635', outfitKind: 'jacket', beard: true, hair: '#38bdf8', hairStyle: 'mohawk', prop: 'shades' },
                { x: 112, skin: '#e0af84', outfit: '#1e293b', trim: '#f43f5e', outfitKind: 'plaid', beard: false, hair: '#facc15', hairStyle: 'spikes', prop: 'piercing' }
            ],
            [
                { x: 54, skin: '#ebd1b4', outfit: '#3f3f46', trim: '#facc15', outfitKind: 'jacket', beard: false, hair: '#a855f7', hairStyle: 'mohawk', prop: 'none' },
                { x: 112, skin: '#dbae85', outfit: '#18181b', trim: '#84cc16', outfitKind: 'plaid', beard: true, hair: '#ef4444', hairStyle: 'short', prop: 'piercing' }
            ]
        ]
    },

    synthwave: {
        id: 'synthwave',
        emoji: '🌴',
        name: '80er Synthwave',
        dropdownLabel: '🌴 80er Synthwave (Neon-Sonne, VHS & Vokuhila)',
        description: 'Retro-Horizont, Neon-Marmor, Vokuhila & verspiegelte Sonnenbrillen.',
        quips: Array.of('Bandsalat!', 'Zu analog!', 'Kein Chorus!', 'Error 1984!', 'VHS kaputt!'),
        praiseQuips: Array.of('Tubular!', 'Total 1984!', 'Neon-Pur!', 'Laser-Hit!', 'Max Synth!'),
        danceKind: 'aerobics',
        speedStyle: { capeColor: '#22d3ee', capeTrim: '#f472b6', vehicleKind: 'delorean', vehicleColor: '#f472b6', rocketColor: '#22d3ee', shoeColor: '#22d3ee', skateColor: '#f472b6' },
        cutoutColor: '#fdf4ff',
        inkColor: '#1a0b2e',
        bgStops: ['#3b0764', '#1e1b4b', '#09051a'],
        backdropKind: 'synthwave_sun_grid',
        frameKind: 'neon_vhs',
        staffKind: 'neon_cyan',
        bottomKind: 'vapor_pillar',
        topKind: 'synth_vhs',
        badgePalette: {
            idle: ['#67e8f9', '#0891b2', '#cffafe', '#091b24'],
            passed: ['#f472b6', '#db2777', '#fce7f3', '#ffffff'],
            hit: ['#fb7185', '#be123c', '#ffe4e6', '#ffffff'],
            glowIdle: ['rgba(34, 211, 238, 0.25)', 'rgba(244, 114, 182, 0.14)']
        },
        hud: { bg: 'rgba(22, 10, 46, 0.88)', border: 'rgba(34, 211, 238, 0.78)', text: '#ecfeff' },
        particles: { pass: ['#22d3ee', '#f472b6'], crash: ['#fb7185', '#fde047', '#22d3ee'], symbol: '♫' },
        hero: { wingKind: 'synth_grid', wingFill: '#22d3ee', stemColor: '#f472b6', headTop: '#6d28d9', headBottom: '#1e1b4b', headRim: '#22d3ee', crownKind: 'sweatband', bowKind: 'keytar' },
        archetypes: [
            [
                { x: 54, skin: '#efc39d', outfit: '#ec4899', trim: '#22d3ee', outfitKind: 'jacket80s', beard: false, hair: '#78350f', hairStyle: 'mullet', prop: 'shades80s' },
                { x: 112, skin: '#e8b68c', outfit: '#06b6d4', trim: '#fde047', outfitKind: 'jacket80s', beard: false, hair: '#f59e0b', hairStyle: 'perm80s', prop: 'sweatband' }
            ],
            [
                { x: 54, skin: '#f1c9a6', outfit: '#7c3aed', trim: '#f472b6', outfitKind: 'jacket80s', beard: true, hair: '#451a03', hairStyle: 'mullet', prop: 'sweatband' },
                { x: 112, skin: '#e4b388', outfit: '#f43f5e', trim: '#67e8f9', outfitKind: 'jacket80s', beard: false, hair: '#27272a', hairStyle: 'perm80s', prop: 'shades80s' }
            ],
            [
                { x: 54, skin: '#ecc39b', outfit: '#0ea5e9', trim: '#f472b6', outfitKind: 'jacket80s', beard: false, hair: '#b45309', hairStyle: 'perm80s', prop: 'sweatband' },
                { x: 112, skin: '#deb084', outfit: '#a21caf', trim: '#fde047', outfitKind: 'jacket80s', beard: true, hair: '#1c1917', hairStyle: 'mullet', prop: 'shades80s' }
            ]
        ]
    },

    rave: {
        id: 'rave',
        emoji: '🎧',
        name: 'Rave · 90er Laser',
        dropdownLabel: '🎧 Rave (Subwoofer-Turm, Discokugel & Glowsticks)',
        description: 'Laser-Lagerhalle, wummernde Woofer, Fischerhüte & Knicklicht-Jubel.',
        quips: Array.of('Kein Drop!', 'Offbeat!', 'BPM?!', 'Langsam!', 'Buh!!'),
        praiseQuips: Array.of('MEGA DROP!', 'PLUR!!', '140 BPM!', 'Rave on!', 'Laser-Gott!'),
        danceKind: 'rave_glow',
        speedStyle: { capeColor: '#a3e635', capeTrim: '#22d3ee', vehicleKind: 'rave_buggy', vehicleColor: '#fde047', rocketColor: '#a3e635', shoeColor: '#22d3ee', skateColor: '#a3e635' },
        cutoutColor: '#ecfccb',
        inkColor: '#090d0b',
        bgStops: ['#052e2b', '#09152b', '#04060d'],
        backdropKind: 'rave_lasers',
        frameKind: 'uv_flyer',
        staffKind: 'uv_lime',
        bottomKind: 'subwoofer',
        topKind: 'rave_disco',
        badgePalette: {
            idle: ['#fde047', '#ca8a04', '#fef9c3', '#121204'],
            passed: ['#4ade80', '#15803d', '#dcfce7', '#052e16'],
            hit: ['#fb7185', '#be123c', '#ffe4e6', '#ffffff'],
            glowIdle: ['rgba(163, 230, 53, 0.25)', 'rgba(34, 211, 238, 0.14)']
        },
        hud: { bg: 'rgba(6, 15, 22, 0.88)', border: 'rgba(163, 230, 53, 0.78)', text: '#ecfccb' },
        particles: { pass: ['#4ade80', '#22d3ee', '#fde047'], crash: ['#fb7185', '#facc15', '#ffffff'], symbol: '✦' },
        hero: { wingKind: 'uv_wing', wingFill: '#bef264', stemColor: '#22d3ee', headTop: '#fde047', headBottom: '#ca8a04', headRim: '#a3e635', crownKind: 'rave_visor', bowKind: 'glowstick' },
        archetypes: [
            [
                { x: 54, skin: '#eec29d', outfit: '#a3e635', trim: '#111827', outfitKind: 'rave_vest', beard: false, hair: '#3f3f46', hairStyle: 'short', prop: 'bucket_hat', glowstick: '#22d3ee' },
                { x: 112, skin: '#e5b38a', outfit: '#22d3ee', trim: '#f472b6', outfitKind: 'rave_vest', beard: false, hair: '#ec4899', hairStyle: 'spikes', prop: 'cyber_goggles', glowstick: '#a3e635' }
            ],
            [
                { x: 54, skin: '#f0cca8', outfit: '#f97316', trim: '#fef08a', outfitKind: 'rave_vest', beard: true, hair: '#1e293b', hairStyle: 'bald', prop: 'cyber_goggles', glowstick: '#f472b6' },
                { x: 112, skin: '#dfb186', outfit: '#a855f7', trim: '#bef264', outfitKind: 'rave_vest', beard: false, hair: '#eab308', hairStyle: 'short', prop: 'bucket_hat', glowstick: '#fde047' }
            ],
            [
                { x: 54, skin: '#ebc098', outfit: '#ec4899', trim: '#67e8f9', outfitKind: 'rave_vest', beard: false, hair: '#22d3ee', hairStyle: 'spikes', prop: 'shades', glowstick: '#a3e635' },
                { x: 112, skin: '#e6b88e', outfit: '#3b82f6', trim: '#fde047', outfitKind: 'rave_vest', beard: false, hair: '#52525b', hairStyle: 'short', prop: 'bucket_hat', glowstick: '#22d3ee' }
            ]
        ]
    },

    goth: {
        id: 'goth',
        emoji: '🦇',
        name: 'Goth · Kathedrale',
        dropdownLabel: '🦇 Goth (Gruft, Kerzen & Fledermaus-Flügel)',
        description: 'Vollmond-Kathedrale, Wasserspeier-Kerzen & blasse Toupet-Gruftis.',
        quips: Array.of('Zu fröhlich!', 'Igitt, Dur!', 'Tragisch!', 'Seufz...', 'Weltschmerz!'),
        praiseQuips: Array.of('Erhaben!', 'Schön düster!', 'Poe-tisch!', 'Dunkel-Top!', 'Kathedral!'),
        danceKind: 'vampire_sway',
        speedStyle: { capeColor: '#581c87', capeTrim: '#e2e8f0', vehicleKind: 'bat_hotrod', vehicleColor: '#312e81', rocketColor: '#7c3aed', shoeColor: '#18181b', skateColor: '#9333ea' },
        cutoutColor: '#e4dfd7',
        inkColor: '#0e0b11',
        bgStops: ['#241736', '#140f1d', '#07050b'],
        backdropKind: 'goth_cathedral_moon',
        frameKind: 'iron_parchment',
        staffKind: 'silver_web',
        bottomKind: 'goth_crypt',
        topKind: 'goth_bat_swing',
        badgePalette: {
            idle: ['#cbd5e1', '#475569', '#f1f5f9', '#0f172a'],
            passed: ['#c4b5fd', '#6d28d9', '#ede9fe', '#ffffff'],
            hit: ['#fca5a5', '#7f1d1d', '#fee2e2', '#ffffff'],
            glowIdle: ['rgba(167, 139, 250, 0.22)', 'rgba(203, 213, 225, 0.10)']
        },
        hud: { bg: 'rgba(14, 10, 20, 0.88)', border: 'rgba(167, 139, 250, 0.55)', text: '#ede9fe' },
        particles: { pass: ['#c4b5fd', '#e2e8f0'], crash: ['#991b1b', '#c4b5fd', '#94a3b8'], symbol: '❦' },
        hero: { wingKind: 'bat', wingFill: '#2e243b', stemColor: '#94a3b8', headTop: '#e2e8f0', headBottom: '#94a3b8', headRim: '#7c3aed', crownKind: 'lace_collar', bowKind: 'ebony_bow' },
        archetypes: [
            [
                { x: 54, skin: '#ebe8ef', outfit: '#18131f', trim: '#94a3b8', outfitKind: 'victorian', beard: false, hair: '#09090b', hairStyle: 'goth_teased', prop: 'kajal' },
                { x: 112, skin: '#e4e0eb', outfit: '#3b0764', trim: '#e2e8f0', outfitKind: 'victorian', beard: true, hair: '#18181b', hairStyle: 'long_rock', prop: 'kajal' }
            ],
            [
                { x: 54, skin: '#f1eef5', outfit: '#1f1926', trim: '#7f1d1d', outfitKind: 'victorian', beard: false, hair: '#09090b', hairStyle: 'goth_teased', prop: 'tophat' },
                { x: 112, skin: '#e5e2eb', outfit: '#27272a', trim: '#cbd5e1', outfitKind: 'victorian', beard: false, hair: '#09090b', hairStyle: 'hood', prop: 'kajal' }
            ],
            [
                { x: 54, skin: '#edeaf2', outfit: '#450a0a', trim: '#e2e8f0', outfitKind: 'victorian', beard: true, hair: '#18181b', hairStyle: 'goth_teased', prop: 'kajal' },
                { x: 112, skin: '#e2dfea', outfit: '#14111a', trim: '#a78bfa', outfitKind: 'victorian', beard: false, hair: '#09090b', hairStyle: 'hood', prop: 'tophat' }
            ]
        ]
    }
};

export function getNoteFlightTheme(themeId) {
    return NOTE_FLIGHT_THEMES[themeId] || NOTE_FLIGHT_THEMES.classic;
}

export function drawThemeBackdrop(ctx, theme, W, H, now = 0) {
    const stops = theme.bgStops || ['#132347', '#0b152c', '#060c1a'];
    const bgGrad = ctx.createRadialGradient(W * 0.45, H * 0.42, 60, W * 0.5, H * 0.5, W * 0.74);
    bgGrad.addColorStop(0, stops[0]);
    bgGrad.addColorStop(0.62, stops[1]);
    bgGrad.addColorStop(1, stops[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (theme.backdropKind === 'spotlights') {
        // Rock Arena Show-Spotlights
        for (let i = 0; i < 4; i++) {
            const baseX = (i + 0.5) * (W / 4);
            const sway = Math.sin(now * 0.0011 + i * 1.4) * 140;
            const g = ctx.createLinearGradient(baseX, 0, baseX + sway, H);
            g.addColorStop(0, i % 2 === 0 ? 'rgba(251, 146, 60, 0.20)' : 'rgba(239, 68, 68, 0.16)');
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(baseX - 28, 0);
            ctx.lineTo(baseX + 28, 0);
            ctx.lineTo(baseX + sway + 170, H);
            ctx.lineTo(baseX + sway - 170, H);
            ctx.closePath();
            ctx.fill();
        }
    } else if (theme.backdropKind === 'brick_graffiti') {
        // Kellerclub Ziegelmauer + subtile Anarchie/Sticker-Doodles
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 1.5;
        for (let y = 40; y < H; y += 36) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
            const offset = ((y / 36) % 2) * 38;
            for (let x = offset; x < W; x += 76) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x, y + 36);
                ctx.stroke();
            }
        }
        // Dezentes Graffiti-Spray im Hintergrund
        ctx.fillStyle = 'rgba(236, 72, 153, 0.07)';
        ctx.beginPath();
        ctx.arc(W * 0.16, H * 0.78, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(163, 230, 53, 0.07)';
        ctx.beginPath();
        ctx.arc(W * 0.82, H * 0.24, 88, 0, Math.PI * 2);
        ctx.fill();
    } else if (theme.backdropKind === 'synthwave_sun_grid') {
        // 80er Retro-Sonne am Horizont
        const sunX = W * 0.5;
        const sunY = H * 0.56;
        const sunR = 148;
        const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
        sunGrad.addColorStop(0, '#fde047');
        sunGrad.addColorStop(0.55, '#fb7185');
        sunGrad.addColorStop(1, '#c026d3');
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        // Horizontale VHS-Streifen durch die Sonne
        ctx.fillStyle = stops[1];
        for (let s = 0; s < 6; s++) {
            const sy = sunY + 12 + s * 22;
            ctx.fillRect(sunX - sunR - 4, sy, sunR * 2 + 8, 5 + s * 1.6);
        }
        ctx.restore();

        // Perspektivisches Neon-Laser-Bodenraster
        const horizonY = H * 0.67;
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.22)';
        ctx.lineWidth = 1.4;
        for (let i = -9; i <= 9; i++) {
            ctx.beginPath();
            ctx.moveTo(W * 0.5 + i * 32, horizonY);
            ctx.lineTo(W * 0.5 + i * 135, H);
            ctx.stroke();
        }
        for (let r = 0; r < 6; r++) {
            const ry = horizonY + Math.pow(r / 5, 1.55) * (H - horizonY);
            ctx.beginPath();
            ctx.moveTo(0, ry);
            ctx.lineTo(W, ry);
            ctx.stroke();
        }
    } else if (theme.backdropKind === 'rave_lasers') {
        // 90er Lagerhallen-Laserkegel + Strobe-Ringe
        for (let i = 0; i < 6; i++) {
            const lx = (i + 0.5) * (W / 6);
            const angle = Math.sin(now * 0.0022 + i * 1.1) * 0.35;
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(163, 230, 53, 0.22)' : (i % 3 === 1 ? 'rgba(34, 211, 238, 0.22)' : 'rgba(244, 114, 182, 0.20)');
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(lx, 0);
            ctx.lineTo(lx + Math.tan(angle) * H, H);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.09)';
        ctx.lineWidth = 2;
        const pulseR = 90 + Math.sin(now * 0.006) * 18;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.52, pulseR, 0, Math.PI * 2);
        ctx.stroke();
    } else if (theme.backdropKind === 'goth_cathedral_moon') {
        // Großer Vollmond + nebelige Kathedralen-Spitzbögen im Hintergrund
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.beginPath();
        ctx.arc(W * 0.78, H * 0.23, 66, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 10, 22, 0.36)';
        for (let ax = 80; ax < W; ax += 260) {
            ctx.beginPath();
            ctx.moveTo(ax - 70, H);
            ctx.lineTo(ax - 70, H * 0.42);
            ctx.quadraticCurveTo(ax, H * 0.18, ax + 70, H * 0.42);
            ctx.lineTo(ax + 70, H);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
    ctx.restore();
}

export function drawThemeStaffLines(ctx, theme, W, height) {
    const centerY = height * 0.52;
    const lineSpacing = 22;
    const colorMap = {
        gold: ['rgba(218, 178, 92, 0.08)', 'rgba(218, 178, 92, 0.34)'],
        chrome_strings: ['rgba(226, 232, 240, 0.10)', 'rgba(251, 146, 60, 0.40)'],
        barbed_tape: ['rgba(163, 230, 53, 0.10)', 'rgba(244, 114, 182, 0.34)'],
        neon_cyan: ['rgba(34, 211, 238, 0.12)', 'rgba(34, 211, 238, 0.50)'],
        uv_lime: ['rgba(163, 230, 53, 0.12)', 'rgba(163, 230, 53, 0.48)'],
        silver_web: ['rgba(203, 213, 225, 0.08)', 'rgba(196, 181, 253, 0.32)']
    };
    const [edgeCol, midCol] = colorMap[theme.staffKind] || colorMap.gold;

    for (let i = -2; i <= 2; i++) {
        const y = centerY + i * lineSpacing;
        const grad = ctx.createLinearGradient(0, y, W, y);
        grad.addColorStop(0, edgeCol);
        grad.addColorStop(0.25, midCol);
        grad.addColorStop(0.75, midCol);
        grad.addColorStop(1, edgeCol);
        ctx.strokeStyle = grad;
        ctx.lineWidth = theme.staffKind === 'neon_cyan' || theme.staffKind === 'uv_lime' ? 2.4 : 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();

        // Punk: kleine Querstriche wie Stacheldraht
        if (theme.staffKind === 'barbed_tape' && (i === -2 || i === 2)) {
            ctx.strokeStyle = 'rgba(244, 114, 182, 0.28)';
            ctx.lineWidth = 1.5;
            for (let bx = 90; bx < W; bx += 160) {
                ctx.beginPath();
                ctx.moveTo(bx - 5, y - 4);
                ctx.lineTo(bx + 5, y + 4);
                ctx.moveTo(bx + 5, y - 4);
                ctx.lineTo(bx - 5, y + 4);
                ctx.stroke();
            }
        }
    }
}

export function drawThemeFrame(ctx, theme, W, H) {
    ctx.save();
    if (theme.frameKind === 'tape_zine') {
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#111111';
        ctx.setLineDash([14, 6]);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.setLineDash([]);
        // Gaffa-Tape-Ecken
        ctx.fillStyle = '#9ca3af';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        [[18, 8, -0.35], [W - 44, 8, 0.35], [18, H - 18, 0.35], [W - 44, H - 18, -0.35]].forEach(([tx, ty, rot]) => {
            ctx.save();
            ctx.translate(tx + 13, ty + 6);
            ctx.rotate(rot);
            ctx.fillRect(-16, -6, 32, 12);
            ctx.strokeRect(-16, -6, 32, 12);
            ctx.restore();
        });
    } else if (theme.frameKind === 'neon_vhs') {
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 7;
        ctx.strokeRect(4, 4, W - 8, H - 8);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(11, 11, W - 22, H - 22);
    } else if (theme.frameKind === 'uv_flyer') {
        ctx.strokeStyle = '#bef264';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, W - 8, H - 8);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(11, 11, W - 22, H - 22);
    } else if (theme.frameKind === 'backstage_pass') {
        ctx.strokeStyle = '#fff6e0';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(10, 10, W - 20, H - 20);
    } else if (theme.frameKind === 'iron_parchment') {
        ctx.strokeStyle = '#d6d1ca';
        ctx.lineWidth = 9;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(10, 10, W - 20, H - 20);
    } else {
        ctx.strokeStyle = '#e8dcc0';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#2d2418';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, W - 20, H - 20);
    }
    ctx.restore();
}

export function drawThemeBottomObstacle(ctx, theme, cx, topY, bottomY, now = 0) {
    if (topY >= bottomY) return;
    const cut = theme.cutoutColor || '#f5eedc';
    const ink = theme.inkColor || '#1b1713';
    const kind = theme.bottomKind;
    ctx.save();

    if (kind === 'amp_stack') {
        // Marshall-Amp-Turm mit Goldblende & Sticker „11“
        const ampW = 86;
        const h = Math.max(40, bottomY - topY);
        ctx.fillStyle = cut;
        ctx.fillRect(cx - ampW / 2 - 4, topY - 4, ampW + 8, h + 10);

        // Oberteil (Verstärker-Top)
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.fillRect(cx - ampW / 2, topY, ampW, 28);
        ctx.strokeRect(cx - ampW / 2, topY, ampW, 28);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(cx - ampW / 2 + 5, topY + 11, ampW - 10, 10);
        ctx.strokeRect(cx - ampW / 2 + 5, topY + 11, ampW - 10, 10);
        for (let kx = -28; kx <= 28; kx += 11) {
            ctx.fillStyle = '#111111';
            ctx.beginPath();
            ctx.arc(cx + kx, topY + 16, 2.3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Boxen-Turm darunter
        const cabTop = topY + 28;
        ctx.fillStyle = '#27272a';
        ctx.fillRect(cx - ampW / 2, cabTop, ampW, bottomY - cabTop);
        ctx.strokeRect(cx - ampW / 2, cabTop, ampW, bottomY - cabTop);
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(cx - ampW / 2 + 7, cabTop + 7, ampW - 14, Math.max(10, bottomY - cabTop - 10));
        // 2x2 Lautsprecher-Membranen
        for (let row = 0; row < 3; row++) {
            const sy = cabTop + 26 + row * 42;
            if (sy + 14 > bottomY) break;
            [-19, 19].forEach(dx => {
                ctx.fillStyle = '#18181b';
                ctx.beginPath();
                ctx.arc(cx + dx, sy, 14, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#71717a';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            });
        }
    } else if (kind === 'punk_speakers') {
        // Zerschraddelte Punk-PA-Boxen mit Gaffa-Tape & Anarchie-Sticker
        const boxW = 84;
        ctx.fillStyle = cut;
        ctx.fillRect(cx - boxW / 2 - 4, topY - 4, boxW + 8, bottomY - topY + 10);
        ctx.fillStyle = '#292524';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.fillRect(cx - boxW / 2, topY, boxW, bottomY - topY);
        ctx.strokeRect(cx - boxW / 2, topY, boxW, bottomY - topY);
        // Gaffa-Streifen quer
        ctx.fillStyle = '#9ca3af';
        ctx.save();
        ctx.translate(cx, topY + 18);
        ctx.rotate(-0.14);
        ctx.fillRect(-38, -5, 76, 10);
        ctx.strokeRect(-38, -5, 76, 10);
        ctx.restore();
        // Speaker + pinker Stern-Sticker
        if (topY + 62 < bottomY) {
            ctx.fillStyle = '#111111';
            ctx.beginPath();
            ctx.arc(cx, topY + 54, 21, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#a3e635';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ec4899';
            ctx.font = '900 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Ⓐ', cx, topY + 60);
        }
    } else if (kind === 'vapor_pillar') {
        // 80er Vaporwave Neon-Säule (Parodie auf Antike + Synthwave)
        const shaftW = 60;
        const capW = 86;
        const capH = 24;
        ctx.fillStyle = cut;
        ctx.fillRect(cx - capW / 2 - 4, topY - 4, capW + 8, capH + 8);
        ctx.fillRect(cx - shaftW / 2 - 4, topY + capH - 2, shaftW + 8, bottomY - topY + 6);

        const sGrad = ctx.createLinearGradient(cx - shaftW / 2, 0, cx + shaftW / 2, 0);
        sGrad.addColorStop(0, '#a21caf');
        sGrad.addColorStop(0.5, '#22d3ee');
        sGrad.addColorStop(1, '#7e22ce');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.fillRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);
        ctx.strokeRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);
        // Neon-Gitterstreifen
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 1.4;
        for (let gy = topY + capH + 14; gy < bottomY; gy += 18) {
            ctx.beginPath();
            ctx.moveTo(cx - shaftW / 2, gy);
            ctx.lineTo(cx + shaftW / 2, gy);
            ctx.stroke();
        }
        ctx.fillStyle = '#f472b6';
        roundRectPath(ctx, cx - capW / 2, topY, capW, capH, 4);
        ctx.fill();
        ctx.strokeStyle = '#083344';
        ctx.stroke();
    } else if (kind === 'subwoofer') {
        // 90er Rave Bass-Subwoofer mit pulsierender Membran + Smiley
        const boxW = 88;
        const beatPulse = Math.abs(Math.sin(now * 0.012)) * 2.5;
        ctx.fillStyle = cut;
        ctx.fillRect(cx - boxW / 2 - 4, topY - 4, boxW + 8, bottomY - topY + 10);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.fillRect(cx - boxW / 2, topY, boxW, bottomY - topY);
        ctx.strokeRect(cx - boxW / 2, topY, boxW, bottomY - topY);
        for (let row = 0; row < 3; row++) {
            const sy = topY + 34 + row * 68;
            if (sy + 20 > bottomY) break;
            ctx.fillStyle = row === 0 ? '#facc15' : '#1e293b';
            ctx.beginPath();
            ctx.arc(cx, sy, 23 + beatPulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#a3e635';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            if (row === 0) {
                // Acid-Smiley auf oberem Woofer
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.arc(cx - 7, sy - 5, 2.5, 0, Math.PI * 2);
                ctx.arc(cx + 7, sy - 5, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#111111';
                ctx.beginPath();
                ctx.arc(cx, sy + 1, 10, 0.2, Math.PI - 0.2);
                ctx.stroke();
            }
        }
    } else if (kind === 'goth_crypt') {
        // Gotische Steinsäule / Gruft-Podest mit brennenden Kerzen an den Ecken
        const shaftW = 62;
        const capW = 90;
        const capH = 26;
        ctx.fillStyle = cut;
        ctx.fillRect(cx - capW / 2 - 4, topY - 4, capW + 8, capH + 8);
        ctx.fillRect(cx - shaftW / 2 - 4, topY + capH - 2, shaftW + 8, bottomY - topY + 6);

        const sGrad = ctx.createLinearGradient(cx - shaftW / 2, 0, cx + shaftW / 2, 0);
        sGrad.addColorStop(0, '#334155');
        sGrad.addColorStop(0.5, '#64748b');
        sGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        ctx.fillRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);
        ctx.strokeRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);

        // Spitzbogen-Relief auf der Säule
        if (topY + capH + 45 < bottomY) {
            ctx.strokeStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(cx - 16, bottomY);
            ctx.lineTo(cx - 16, topY + capH + 26);
            ctx.quadraticCurveTo(cx, topY + capH + 6, cx + 16, topY + capH + 26);
            ctx.lineTo(cx + 16, bottomY);
            ctx.stroke();
        }
        // Kapitell + kleine flackernde Wachskerze
        ctx.fillStyle = '#475569';
        roundRectPath(ctx, cx - capW / 2, topY, capW, capH, 4);
        ctx.fill();
        ctx.stroke();
        [-capW / 2 + 8, capW / 2 - 8].forEach(kx => {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(cx + kx - 3, topY - 12, 6, 12);
            ctx.strokeRect(cx + kx - 3, topY - 12, 6, 12);
            ctx.fillStyle = Math.floor(now / 120) % 2 === 0 ? '#fbbf24' : '#f97316';
            ctx.beginPath();
            ctx.ellipse(cx + kx, topY - 16, 3, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        });
    } else {
        // Default / classic: Antike Marmorsäule
        const shaftW = 58;
        const capW = 86;
        const capH = 26;
        ctx.fillStyle = cut;
        ctx.fillRect(cx - capW / 2 - 4, topY - 4, capW + 8, capH + 8);
        ctx.fillRect(cx - shaftW / 2 - 4, topY + capH - 2, shaftW + 8, bottomY - topY + 6);

        const sGrad = ctx.createLinearGradient(cx - shaftW / 2, 0, cx + shaftW / 2, 0);
        sGrad.addColorStop(0, '#c6beab');
        sGrad.addColorStop(0.35, '#ebe5d6');
        sGrad.addColorStop(0.75, '#d6cebb');
        sGrad.addColorStop(1, '#a99f8c');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = '#241e18';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);
        ctx.strokeRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);

        ctx.strokeStyle = 'rgba(72, 62, 48, 0.45)';
        ctx.lineWidth = 1.6;
        for (let dx = -20; dx <= 20; dx += 10) {
            ctx.beginPath();
            ctx.moveTo(cx + dx, topY + capH + 3);
            ctx.lineTo(cx + dx, bottomY);
            ctx.stroke();
        }
        ctx.fillStyle = '#e6decb';
        ctx.strokeStyle = '#241e18';
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, cx - capW / 2, topY, capW, capH, 5);
        ctx.fill();
        ctx.stroke();
        [-capW / 2 + 10, capW / 2 - 10].forEach(vx => {
            ctx.fillStyle = '#d7ceb8';
            ctx.beginPath();
            ctx.arc(cx + vx, topY + capH / 2 + 1, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + vx, topY + capH / 2 + 1, 3.2, 0, Math.PI * 1.7);
            ctx.stroke();
        });
    }
    ctx.restore();
}

export function drawThemeTopObstacle(ctx, theme, cx, plankY) {
    const cut = theme.cutoutColor || '#f5eedc';
    const ink = theme.inkColor || '#21160d';
    const kind = theme.topKind;
    const plankW = 96;
    const plankH = 12;
    const ropeOffset = plankW / 2 - 9;
    ctx.save();

    // Seile / Ketten / Laser nach oben
    const ropeColors = {
        wood_swing: '#b48a52',
        rock_truss: '#64748b',
        punk_skate: '#71717a',
        synth_vhs: '#22d3ee',
        rave_disco: '#a3e635',
        goth_bat_swing: '#475569'
    };
    const ropeCol = ropeColors[kind] || '#b48a52';

    ctx.strokeStyle = cut;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - ropeOffset, 0); ctx.lineTo(cx - ropeOffset, plankY);
    ctx.moveTo(cx + ropeOffset, 0); ctx.lineTo(cx + ropeOffset, plankY);
    ctx.stroke();

    ctx.strokeStyle = ropeCol;
    ctx.lineWidth = 3.5;
    if (kind === 'rock_truss' || kind === 'punk_skate' || kind === 'goth_bat_swing') {
        ctx.setLineDash([6, 4]); // Kettenglieder-Look
    }
    ctx.beginPath();
    ctx.moveTo(cx - ropeOffset, 0); ctx.lineTo(cx - ropeOffset, plankY);
    ctx.moveTo(cx + ropeOffset, 0); ctx.lineTo(cx + ropeOffset, plankY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cutout hinter Plattform
    ctx.fillStyle = cut;
    roundRectPath(ctx, cx - plankW / 2 - 3, plankY - plankH - 3, plankW + 6, plankH + 6, 4);
    ctx.fill();

    if (kind === 'rock_truss') {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH, plankW, plankH, 3);
        ctx.fill();
        ctx.stroke();
        // 2 Mini-Bühnenspots unter der Truss
        [-28, 28].forEach(sx => {
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(cx + sx, plankY + 3, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    } else if (kind === 'punk_skate') {
        // Skateboard als Schaukel mit bunten Rollen drunter
        ctx.fillStyle = '#ec4899';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2 - 4, plankY - plankH, plankW + 8, plankH, 6);
        ctx.fill();
        ctx.stroke();
        [-28, 28].forEach(wx => {
            ctx.fillStyle = '#a3e635';
            ctx.beginPath();
            ctx.arc(cx + wx, plankY + 3, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
    } else if (kind === 'synth_vhs') {
        // Fliegende 80er-VHS-Kassette als Schaukel
        ctx.fillStyle = '#1e1b4b';
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH - 2, plankW, plankH + 2, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(cx - 24, plankY - plankH + 1, 48, 6);
    } else if (kind === 'rave_disco') {
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH, plankW, plankH, 4);
        ctx.fill();
        ctx.stroke();
        // Kleine Discokugel unter der Schaukel
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(cx, plankY + 8, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (kind === 'goth_bat_swing') {
        ctx.fillStyle = '#1f1926';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH, plankW, plankH, 3);
        ctx.fill();
        ctx.stroke();
        // Kleine rote Samt-Verzierung
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(cx - 26, plankY - plankH + 2, 52, 4);
    } else {
        const wGrad = ctx.createLinearGradient(cx, plankY - plankH, cx, plankY);
        wGrad.addColorStop(0, '#9f6b3a');
        wGrad.addColorStop(1, '#6f4621');
        ctx.fillStyle = wGrad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH, plankW, plankH, 3);
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}

export function drawThemeHeroWings(ctx, theme, now) {
    const flap = Math.sin(now * 0.018) * 0.35;
    const cut = theme.cutoutColor || '#f5eedc';
    const ink = theme.inkColor || '#1b1713';
    const wk = theme.hero?.wingKind || 'feather';

    ctx.save();
    ctx.translate(-10, -4);
    ctx.rotate(-0.35 + flap);
    ctx.fillStyle = theme.hero?.wingFill || cut;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;

    if (wk === 'bat') {
        // Fledermaus-Flügel
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-27, -17);
        ctx.lineTo(-21, -5);
        ctx.lineTo(-29, 2);
        ctx.lineTo(-16, 4);
        ctx.lineTo(-20, 11);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (wk === 'lightning' || wk === 'uv_wing') {
        // Zackige Blitz-/Laser-Flügel
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, -16);
        ctx.lineTo(-18, -4);
        ctx.lineTo(-30, 3);
        ctx.lineTo(-5, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (wk === 'safetypin') {
        // Sicherheitsnadel als Punk-Flügel
        ctx.fillStyle = '#e5e7eb';
        ctx.beginPath();
        roundRectPath(ctx, -28, -7, 26, 11, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ec4899';
        ctx.beginPath();
        ctx.arc(-23, -1.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
    } else if (wk === 'synth_grid') {
        // 80er Retro-Flügel mit Neon-Streifen
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-28, -14);
        ctx.lineTo(-24, 6);
        ctx.lineTo(-4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8, -3); ctx.lineTo(-24, -7);
        ctx.moveTo(-7, 2); ctx.lineTo(-22, 1);
        ctx.stroke();
    } else {
        // Klassische Engels-/Vogelflügel
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-24, -18, -28, -4);
        ctx.quadraticCurveTo(-22, 6, -4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}

export function drawThemeHeroBow(ctx, theme) {
    const bk = theme.hero?.bowKind || 'cello';
    const cut = theme.cutoutColor || '#f5eedc';
    ctx.save();
    ctx.translate(21, -2);
    ctx.rotate(0.28);

    if (bk === 'electric_guitar') {
        ctx.strokeStyle = cut;
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 16); ctx.stroke();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 10); ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 10, 6.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    } else if (bk === 'keytar') {
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        roundRectPath(ctx, -4, -15, 8, 28, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-2, -10, 4, 18);
    } else if (bk === 'glowstick') {
        ctx.strokeStyle = cut;
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
    } else if (bk === 'spiked_bat') {
        ctx.strokeStyle = cut;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
    } else {
        // Cello- oder Ebenholz-Bogen (Classic & Goth)
        ctx.strokeStyle = cut;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.strokeStyle = bk === 'ebony_bow' ? '#312e81' : '#8b4513';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(2.2, -16); ctx.lineTo(2.2, 16); ctx.stroke();
    }
    ctx.restore();
}

export function drawThemeHeroCrown(ctx, theme) {
    const ck = theme.hero?.crownKind || 'none';
    if (ck === 'none') return;
    ctx.save();
    if (ck === 'headband' || ck === 'sweatband') {
        ctx.fillStyle = ck === 'headband' ? '#ef4444' : '#f472b6';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, -12, -8, 24, 4.5, 2);
        ctx.fill();
        ctx.stroke();
    } else if (ck === 'mohawk') {
        ctx.fillStyle = '#ec4899';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-9, -8);
        ctx.lineTo(-4, -22);
        ctx.lineTo(1, -11);
        ctx.lineTo(6, -21);
        ctx.lineTo(10, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    } else if (ck === 'rave_visor') {
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, -5, -4.5, 16, 6, 2);
        ctx.fill();
        ctx.stroke();
    } else if (ck === 'lace_collar') {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-12, 10);
        ctx.lineTo(-6, 15);
        ctx.lineTo(0, 12);
        ctx.lineTo(6, 15);
        ctx.lineTo(12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}

export function drawThemedSpectator(g, cfg, theme, pose, isOutlinePass) {
    const cx = cfg.x;
    const baseY = 104;
    const cut = theme.cutoutColor || '#f5eedc';
    const ink = theme.inkColor || '#1b1713';
    g.save();

    if (isOutlinePass) {
        g.fillStyle = cut;
        g.strokeStyle = cut;
        g.lineWidth = 10;
        g.lineJoin = 'round';
        g.lineCap = 'round';
    } else {
        g.strokeStyle = ink;
        g.lineWidth = 2.2;
        g.lineJoin = 'round';
        g.lineCap = 'round';
    }

    const isDance = pose === 'dance0' || pose === 'dance1';
    const dancePhase = pose === 'dance1' ? 1 : 0;

    // Beine & Schuhe (beim Tanzen abwechselnd angehoben!)
    const legColor = cfg.outfitKind === 'toga' ? '#d6aa82' : '#1f2937';
    const shoeColor = cfg.outfitKind === 'toga' ? '#6f4827' : '#111111';
    [-8, 8].forEach((dx, legIdx) => {
        const lift = isDance ? (legIdx === dancePhase ? -7 : 0) : 0;
        const stepX = isDance ? (legIdx === dancePhase ? (dx > 0 ? 3 : -3) : 0) : 0;
        g.fillStyle = isOutlinePass ? cut : legColor;
        g.beginPath();
        g.rect(cx + dx + stepX - 4, baseY - 18 + lift, 8, 13);
        if (isOutlinePass) g.stroke();
        else { g.fill(); g.stroke(); }

        g.fillStyle = isOutlinePass ? cut : shoeColor;
        g.beginPath();
        g.ellipse(cx + dx + stepX + (dx > 0 ? 2 : -1), baseY - 3 + lift, 7, 3.5, isDance && lift < 0 ? (dx > 0 ? -0.25 : 0.25) : 0, 0, Math.PI * 2);
        if (isOutlinePass) g.stroke();
        else { g.fill(); g.stroke(); }
    });

    // Oberkörper / Outfit
    g.fillStyle = isOutlinePass ? cut : cfg.outfit;
    g.beginPath();
    g.moveTo(cx - 17, baseY - 16);
    g.lineTo(cx - 14, baseY - 54);
    g.lineTo(cx + 14, baseY - 54);
    g.lineTo(cx + 17, baseY - 16);
    g.closePath();
    if (isOutlinePass) g.stroke();
    else {
        g.fill();
        g.stroke();
        g.fillStyle = cfg.trim;
        if (cfg.outfitKind === 'toga') {
            g.beginPath();
            g.moveTo(cx - 13, baseY - 53);
            g.lineTo(cx + 13, baseY - 26);
            g.lineTo(cx + 15, baseY - 19);
            g.lineTo(cx - 15, baseY - 43);
            g.closePath();
            g.fill();
            g.stroke();
        } else if (cfg.outfitKind === 'victorian') {
            // Weißes Rüschen-Dreieck + Samtkragen
            g.beginPath();
            g.moveTo(cx - 6, baseY - 53);
            g.lineTo(cx + 6, baseY - 53);
            g.lineTo(cx, baseY - 30);
            g.closePath();
            g.fill();
            g.stroke();
        } else {
            // Revers / Weste / Neon-Streifen
            g.fillRect(cx - 12, baseY - 52, 5, 34);
            g.fillRect(cx + 7, baseY - 52, 5, 34);
            g.strokeRect(cx - 12, baseY - 52, 5, 34);
            g.strokeRect(cx + 7, baseY - 52, 5, 34);
        }
    }

    // Kopf (Terry-Gilliam-Cutout)
    const headY = baseY - 70;
    const headTilt = pose === 'listening'
        ? 0.08
        : (pose === 'offended' ? -0.07 : (isDance ? (dancePhase === 0 ? -0.15 : 0.15) : 0));
    g.save();
    g.translate(cx, headY);
    g.rotate(headTilt);

    // Lange Haare hinterm Kopf (Rock / Vokuhila / Goth)
    if (cfg.hairStyle === 'long_rock' || cfg.hairStyle === 'mullet' || cfg.hairStyle === 'big_hair' || cfg.hairStyle === 'perm80s') {
        g.fillStyle = isOutlinePass ? cut : cfg.hair;
        g.beginPath();
        g.ellipse(0, 2, 20, 19, 0, 0, Math.PI * 2);
        if (isOutlinePass) g.stroke();
        else { g.fill(); g.stroke(); }
    }

    // Übergroße Comic-Ohren
    g.fillStyle = isOutlinePass ? cut : cfg.skin;
    [-16, 16].forEach(ex => {
        g.beginPath();
        g.ellipse(ex, 2, pose === 'listening' ? 7 : 5, pose === 'listening' ? 9 : 6.5, 0, 0, Math.PI * 2);
        if (isOutlinePass) g.stroke();
        else { g.fill(); g.stroke(); }
    });

    // Gesicht
    g.fillStyle = isOutlinePass ? cut : cfg.skin;
    g.beginPath();
    g.ellipse(0, 0, 15, 17, 0, 0, Math.PI * 2);
    if (isOutlinePass) g.stroke();
    else { g.fill(); g.stroke(); }

    if (!isOutlinePass) {
        if (cfg.beard) {
            g.fillStyle = cfg.hair;
            g.beginPath();
            g.moveTo(-13, 4);
            g.quadraticCurveTo(0, 24, 13, 4);
            g.quadraticCurveTo(0, 11, -13, 4);
            g.closePath();
            g.fill();
            g.stroke();
        }

        // Frisur & Kopfbedeckung je Genre-Parodie
        if (cfg.prop === 'helmet') {
            g.fillStyle = '#c89b3c';
            g.beginPath();
            g.arc(0, -5, 16, Math.PI, 0);
            g.lineTo(16, -2); g.lineTo(-16, -2);
            g.closePath();
            g.fill(); g.stroke();
            g.fillStyle = '#b93829';
            g.beginPath();
            g.ellipse(0, -21, 13, 6, 0, Math.PI, 0);
            g.fill(); g.stroke();
        } else if (cfg.hairStyle === 'mohawk') {
            g.fillStyle = cfg.hair;
            g.beginPath();
            g.moveTo(-6, -11);
            g.lineTo(-3, -32);
            g.lineTo(1, -20);
            g.lineTo(5, -31);
            g.lineTo(7, -11);
            g.closePath();
            g.fill(); g.stroke();
        } else if (cfg.hairStyle === 'spikes') {
            g.fillStyle = cfg.hair;
            g.beginPath();
            g.moveTo(-14, -7);
            g.lineTo(-15, -22);
            g.lineTo(-7, -16);
            g.lineTo(0, -27);
            g.lineTo(7, -16);
            g.lineTo(15, -22);
            g.lineTo(14, -7);
            g.closePath();
            g.fill(); g.stroke();
        } else if (cfg.hairStyle === 'goth_teased') {
            g.fillStyle = cfg.hair;
            g.beginPath();
            g.arc(0, -10, 18, Math.PI * 0.9, Math.PI * 2.1);
            g.fill(); g.stroke();
        } else if (cfg.hairStyle === 'hood') {
            g.fillStyle = '#18131f';
            g.beginPath();
            g.arc(0, -4, 17, Math.PI * 0.85, Math.PI * 2.15);
            g.fill(); g.stroke();
        } else if (cfg.hairStyle !== 'bald') {
            g.fillStyle = cfg.hair;
            g.beginPath();
            g.arc(0, -6, 15, Math.PI * 0.95, Math.PI * 2.05);
            g.fill(); g.stroke();
        }

        if (cfg.prop === 'bandana' || cfg.prop === 'sweatband') {
            g.fillStyle = cfg.prop === 'bandana' ? '#dc2626' : '#ec4899';
            roundRectPath(g, -15, -13, 30, 5, 2);
            g.fill(); g.stroke();
        } else if (cfg.prop === 'bucket_hat') {
            g.fillStyle = '#a3e635';
            g.beginPath();
            g.arc(0, -11, 14, Math.PI, 0);
            g.fill(); g.stroke();
            g.fillStyle = '#fde047';
            g.beginPath();
            g.ellipse(0, -10, 21, 4.5, 0, 0, Math.PI * 2);
            g.fill(); g.stroke();
        } else if (cfg.prop === 'tophat') {
            g.fillStyle = '#18181b';
            g.fillRect(-10, -31, 20, 16);
            g.strokeRect(-10, -31, 20, 16);
            g.fillRect(-17, -16, 34, 4);
            g.strokeRect(-17, -16, 34, 4);
        }

        // Kajal für Goth
        if (cfg.prop === 'kajal') {
            g.fillStyle = '#18181b';
            [-5.5, 5.5].forEach(ex => {
                g.beginPath();
                g.arc(ex, -3, 5.6, 0, Math.PI * 2);
                g.fill();
            });
        }

        // Expressive Augen oder Coole Sonnenbrille
        if (cfg.prop === 'shades' || cfg.prop === 'shades80s' || cfg.prop === 'cyber_goggles') {
            g.fillStyle = cfg.prop === 'shades80s' ? '#22d3ee' : (cfg.prop === 'cyber_goggles' ? '#a3e635' : '#111111');
            roundRectPath(g, -13, -7, 11, 8, 2);
            g.fill(); g.stroke();
            roundRectPath(g, 2, -7, 11, 8, 2);
            g.fill(); g.stroke();
            g.beginPath(); g.moveTo(-2, -3); g.lineTo(2, -3); g.stroke();
        } else {
            g.fillStyle = '#ffffff';
            [-5.5, 5.5].forEach(ex => {
                g.beginPath();
                g.ellipse(ex, -3, 4.2, 4.6, 0, 0, Math.PI * 2);
                g.fill(); g.stroke();
                g.fillStyle = '#141414';
                g.beginPath();
                const py = pose === 'applause' ? -4 : -2.5;
                g.arc(ex, py, 1.8, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = '#ffffff';
            });
        }

        // Große Comic-Nase (+ Punk-Nasenring)
        g.fillStyle = '#d99e72';
        g.beginPath();
        g.ellipse(1, 2, 3.3, 4.5, 0.2, 0, Math.PI * 2);
        g.fill(); g.stroke();
        if (cfg.prop === 'piercing') {
            g.strokeStyle = '#e5e7eb';
            g.lineWidth = 1.6;
            g.beginPath();
            g.arc(2, 5.5, 2.2, 0, Math.PI * 2);
            g.stroke();
        }

        // Augenbrauen & Mund
        g.strokeStyle = ink;
        g.lineWidth = 2.2;
        if (pose === 'offended') {
            g.beginPath();
            g.moveTo(-10, -10); g.lineTo(-2, -7);
            g.moveTo(10, -10); g.lineTo(2, -7);
            g.stroke();
            g.beginPath();
            g.arc(0, 11, 5.5, Math.PI * 1.15, Math.PI * 1.85);
            g.stroke();
        } else if (pose === 'applause' || isDance) {
            g.fillStyle = 'rgba(232, 93, 93, 0.45)';
            g.beginPath();
            g.arc(-8, 4, 3, 0, Math.PI * 2);
            g.arc(8, 4, 3, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#70201c';
            g.beginPath();
            g.arc(0, 7, isDance ? 7 : 6.5, 0, Math.PI);
            g.closePath();
            g.fill(); g.stroke();
        } else {
            g.fillStyle = '#7a332b';
            g.beginPath();
            g.ellipse(0, 9.5, 3.2, 4, 0, 0, Math.PI * 2);
            g.fill(); g.stroke();
        }
    }
    g.restore();

    // Arme & Hände je Pose (inkl. Genre-spezifische Tanzposen + Glowsticks!)
    g.fillStyle = isOutlinePass ? cut : cfg.skin;
    if (isDance) {
        const dk = theme.danceKind || 'waltz';
        const flip = dancePhase === 0 ? 1 : -1;
        [-1, 1].forEach(dir => {
            const shoulderX = cx + dir * 13;
            const shoulderY = baseY - 47;
            let handX = cx + dir * 23;
            let handY = headY + 4;

            if (dk === 'waltz') {
                // Antiker Walzer / Sirtaki: Arme elegant geschwungen
                handX = cx + dir * 24;
                handY = headY + (dir * flip > 0 ? -12 : 16);
            } else if (dk === 'headbang') {
                // Rock: Pommesgabeln abwechselnd hoch & tief gepumpt
                handX = cx + dir * (dir * flip > 0 ? 19 : 24);
                handY = headY + (dir * flip > 0 ? -16 : 6);
            } else if (dk === 'pogo') {
                // Punk: Beide Arme wild hochgerissen
                handX = cx + dir * (dancePhase === 0 ? 22 : 14);
                handY = headY - (dancePhase === 0 ? 14 : 20);
            } else if (dk === 'aerobics') {
                // 80s Synthwave: Geometrischer Aerobic-/Roboter-Winkel
                handX = cx + dir * (dir * flip > 0 ? 26 : 12);
                handY = dir * flip > 0 ? headY - 12 : baseY - 24;
            } else if (dk === 'rave_glow') {
                // Rave: Knicklicht-V / überkreuztes Zappeln
                handX = dancePhase === 0 ? (cx + dir * 22) : (cx - dir * 5);
                handY = headY - (dancePhase === 0 ? 15 : 8);
            } else if (dk === 'vampire_sway') {
                // Goth: Dramatischer Vampir-Arm vors Gesicht + zweiter Arm schwungvoll seitlich
                if (dir * flip > 0) {
                    handX = cx - dir * 6;
                    handY = headY + 11;
                } else {
                    handX = cx + dir * 25;
                    handY = headY - 6;
                }
            }

            g.beginPath();
            g.moveTo(shoulderX, shoulderY);
            g.lineTo(handX, handY);
            g.lineTo(handX - dir * 4, handY + 5);
            g.lineTo(shoulderX - dir * 3, shoulderY + 6);
            g.closePath();
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }

            g.beginPath();
            g.arc(handX, handY, 4.3, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }

            if (!isOutlinePass) {
                if (dk === 'headbang') {
                    // Kleine Pommesgabel-Finger
                    g.strokeStyle = cfg.skin;
                    g.lineWidth = 2;
                    g.beginPath();
                    g.moveTo(handX - 2.5, handY - 2); g.lineTo(handX - 3.5, handY - 8);
                    g.moveTo(handX + 2.5, handY - 2); g.lineTo(handX + 3.5, handY - 8);
                    g.stroke();
                    g.strokeStyle = ink;
                    g.lineWidth = 2.2;
                } else if (cfg.glowstick || dk === 'rave_glow') {
                    g.strokeStyle = cfg.glowstick || '#a3e635';
                    g.lineWidth = 3.2;
                    g.beginPath();
                    g.moveTo(handX, handY);
                    g.lineTo(handX + dir * 5, handY - 14);
                    g.stroke();
                    g.strokeStyle = ink;
                    g.lineWidth = 2.2;
                }
            }
        });
    } else if (pose === 'listening') {
        [-1, 1].forEach(dir => {
            g.beginPath();
            g.moveTo(cx + dir * 13, baseY - 48);
            g.lineTo(cx + dir * 24, headY - 2);
            g.lineTo(cx + dir * 18, headY - 8);
            g.lineTo(cx + dir * 9, baseY - 43);
            g.closePath();
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
            g.beginPath();
            g.ellipse(cx + dir * 21, headY - 3, 4.5, 6, dir * 0.25, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
        });
    } else if (pose === 'applause') {
        [-1, 1].forEach(dir => {
            g.beginPath();
            g.moveTo(cx + dir * 13, baseY - 47);
            g.lineTo(cx + dir * 6, headY + 12);
            g.lineTo(cx + dir * 2, headY + 8);
            g.lineTo(cx + dir * 10, baseY - 41);
            g.closePath();
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
            g.beginPath();
            g.ellipse(cx + dir * 4, headY + 10, 4.5, 5.5, dir * -0.25, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }

            if (!isOutlinePass && cfg.glowstick) {
                g.strokeStyle = cfg.glowstick;
                g.lineWidth = 3;
                g.beginPath();
                g.moveTo(cx + dir * 4, headY + 10);
                g.lineTo(cx + dir * 10, headY - 6);
                g.stroke();
                g.strokeStyle = ink;
                g.lineWidth = 2.2;
            }
        });
    } else {
        [-1, 1].forEach(dir => {
            g.beginPath();
            g.moveTo(cx + dir * 13, baseY - 46);
            g.lineTo(cx + dir * 22, baseY - 56);
            g.lineTo(cx + dir * 18, baseY - 62);
            g.lineTo(cx + dir * 10, baseY - 42);
            g.closePath();
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
            g.beginPath();
            g.arc(cx + dir * 20, baseY - 60, 4.5, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
        });
    }
    g.restore();
}

/**
 * Zeichnet die 4 Geschwindigkeitsstufen rund um die fliegende Note (im passenden Genre-Stil):
 *   Stufe 1: Zu Fuß (strampelnde Cartoon-Beine mit Genre-Schuhen)
 *   Stufe 2: Rollschuhe / Skates + Fahrtwind
 *   Stufe 3: Genre-Fahrzeug (Streitwagen / Chopper / Punk-Scooter / DeLorean / Rave-Buggy / Bat-Hotrod)
 *   Stufe 4: Genre-Rakete + Superman-Pose mit wehendem Cape
 */
export function drawThemeHeroSpeedVisual(ctx, theme, speedTier = 1, now = 0, layer = 'back') {
    const ss = theme.speedStyle || { capeColor: '#b91c1c', capeTrim: '#fbbf24', vehicleKind: 'chariot', vehicleColor: '#d4a644', rocketColor: '#dc2626', shoeColor: '#8b5e34', skateColor: '#eab308' };
    const cut = theme.cutoutColor || '#f5eedc';
    const ink = theme.inkColor || '#1b1713';
    const stride = Math.sin(now * (speedTier === 1 ? 0.018 : 0.024));
    ctx.save();

    if (layer === 'back') {
        // Geschwindigkeits-Streifen ab Stufe 2
        if (speedTier >= 2) {
            ctx.strokeStyle = speedTier >= 4 ? ss.capeTrim : 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = speedTier >= 4 ? 2.4 : 1.6;
            const count = speedTier + 1;
            for (let i = 0; i < count; i++) {
                const ly = -12 + i * 9;
                const offset = ((now * (0.14 + speedTier * 0.05) + i * 17) % 28);
                ctx.beginPath();
                ctx.moveTo(-26 - offset, ly);
                ctx.lineTo(-42 - offset - speedTier * 4, ly);
                ctx.stroke();
            }
        }

        if (speedTier === 1) {
            // STUFE 1: Zu Fuß – witzige strampelnde Cartoon-Beine mit Genre-Schuhen
            [-1, 1].forEach((side, idx) => {
                const swing = stride * (idx === 0 ? 7 : -7);
                const lift = Math.max(0, -stride * (idx === 0 ? 4 : -4));
                ctx.strokeStyle = cut;
                ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(side * 4, 11); ctx.lineTo(side * 4 + swing, 24 - lift); ctx.stroke();
                ctx.strokeStyle = ink;
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(side * 4, 11); ctx.lineTo(side * 4 + swing, 24 - lift); ctx.stroke();

                ctx.fillStyle = ss.shoeColor;
                ctx.strokeStyle = ink;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(side * 4 + swing + 3, 25 - lift, 6, 3.2, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            });
        } else if (speedTier === 2) {
            // STUFE 2: Rollschuhe / Skates mit bunten Rollen
            [-1, 1].forEach((side, idx) => {
                const swing = stride * (idx === 0 ? 5 : -5);
                ctx.strokeStyle = ink;
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.moveTo(side * 4, 11); ctx.lineTo(side * 4 + swing, 23); ctx.stroke();

                const sx = side * 4 + swing;
                const sy = 24;
                ctx.fillStyle = ss.skateColor;
                ctx.strokeStyle = ink;
                ctx.lineWidth = 1.5;
                roundRectPath(ctx, sx - 6, sy - 4, 14, 6, 2);
                ctx.fill(); ctx.stroke();

                // 2 bunte Rollschuh-Räder
                [-3, 4].forEach(wx => {
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(sx + wx, sy + 4, 2.7, 0, Math.PI * 2);
                    ctx.fill(); ctx.stroke();
                });
            });
        } else if (speedTier === 3) {
            // STUFE 3: Genre-Auto / Motorrad direkt unter der Note
            const vk = ss.vehicleKind || 'chariot';
            const bounce = Math.sin(now * 0.03) * 1.2;
            ctx.translate(0, 17 + bounce);

            // Cutout-Umriss
            ctx.fillStyle = cut;
            roundRectPath(ctx, -28, -9, 58, 17, 7);
            ctx.fill();

            // Fahrzeugkörper je Genre
            ctx.fillStyle = ss.vehicleColor;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2;
            if (vk === 'chopper' || vk === 'punk_scooter') {
                // Motorrad-/Chopper-Rahmen + Lenker vorn + Auspuffflamme hinten
                roundRectPath(ctx, -22, -7, 42, 11, 5);
                ctx.fill(); ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(14, -6); ctx.lineTo(20, -16); ctx.lineTo(14, -18);
                ctx.stroke();
                // Auspuff-Flamme
                ctx.fillStyle = Math.floor(now / 80) % 2 === 0 ? '#facc15' : '#ef4444';
                ctx.beginPath();
                ctx.moveTo(-22, -2); ctx.lineTo(-34 - Math.random() * 5, -5); ctx.lineTo(-29, 0); ctx.lineTo(-34, 4); ctx.lineTo(-22, 3);
                ctx.closePath();
                ctx.fill();
            } else if (vk === 'delorean' || vk === 'bat_hotrod' || vk === 'rave_buggy') {
                // Flacher Sportwagen / Bat-Hotrod / Techno-Buggy
                ctx.beginPath();
                ctx.moveTo(-25, 4);
                ctx.lineTo(-23, -5);
                ctx.lineTo(-8, -9);
                ctx.lineTo(12, -8);
                ctx.lineTo(27, -2);
                ctx.lineTo(25, 5);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                // Spoiler / Scheinwerfer
                ctx.fillStyle = ss.capeTrim;
                ctx.fillRect(21, -2, 5, 3);
            } else {
                // Antiker goldener Mini-Streitwagen
                ctx.beginPath();
                ctx.moveTo(-22, -6);
                ctx.lineTo(20, -6);
                ctx.quadraticCurveTo(26, 2, 16, 6);
                ctx.lineTo(-22, 6);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
            }

            // 2 drehende Räder
            [-15, 15].forEach(wx => {
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = ss.capeTrim;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(wx, 6, 6.2, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            });
        } else if (speedTier >= 4) {
            // STUFE 4 (HÖCHSTSTUFE): Wehendes Superman-Cape + Genre-Rakete unter der Note!
            const wave1 = Math.sin(now * 0.022) * 6;
            const wave2 = Math.cos(now * 0.028) * 5;

            // Wehendes Cape hinter dem Notenkopf
            ctx.fillStyle = ss.capeColor;
            ctx.strokeStyle = cut;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-6, -7);
            ctx.quadraticCurveTo(-28, -14 + wave1, -54, -4 + wave2);
            ctx.lineTo(-47, 10 + wave1 * 0.7);
            ctx.quadraticCurveTo(-24, 5 + wave2 * 0.5, -4, 7);
            ctx.closePath();
            ctx.stroke();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.8;
            ctx.fill();
            ctx.stroke();

            // Genre-Rakete unter der Superman-Note
            ctx.save();
            ctx.translate(0, 17);
            // Flammen-Schweif hinten
            const flameLen = 20 + Math.sin(now * 0.05) * 6;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-20, -5);
            ctx.lineTo(-22 - flameLen, 0);
            ctx.lineTo(-20, 5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(-20, -2.5);
            ctx.lineTo(-16 - flameLen * 0.65, 0);
            ctx.lineTo(-20, 2.5);
            ctx.closePath();
            ctx.fill();

            // Raketen-Körper im Cutout-Look
            ctx.fillStyle = cut;
            roundRectPath(ctx, -24, -8, 48, 16, 7);
            ctx.fill();

            ctx.fillStyle = ss.rocketColor;
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.8;
            roundRectPath(ctx, -21, -6, 34, 12, 4);
            ctx.fill(); ctx.stroke();

            // Raketenspitze
            ctx.fillStyle = ss.capeTrim;
            ctx.beginPath();
            ctx.moveTo(12, -6);
            ctx.lineTo(27, 0);
            ctx.lineTo(12, 6);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Heckflossen
            ctx.fillStyle = ss.capeTrim;
            ctx.beginPath();
            ctx.moveTo(-18, -6); ctx.lineTo(-25, -12); ctx.lineTo(-12, -6);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
    } else if (layer === 'front' && speedTier >= 4) {
        // STUFE 4 Vordergrund: Vorgestreckter Superman-Heldenarm mit Faust!
        ctx.fillStyle = cut;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(31, -6);
        ctx.lineTo(30, -1);
        ctx.lineTo(11, 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = ss.capeTrim;
        ctx.beginPath();
        ctx.arc(32, -4, 4.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
    }

    ctx.restore();
}
