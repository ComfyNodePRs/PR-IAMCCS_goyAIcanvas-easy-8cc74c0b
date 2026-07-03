export const GOYA_BUILD_INFO = Object.freeze({
    id: 'GOYA-EASY-KREA2-SETTINGS-FIX-20260703-01',
    label: 'Easy Krea 2 settings fix 01',
    date: '2026-07-03',
    entrypoint: 'web/index.js -> web/IAMCCS_EasyFullNodeUI.js',
});

export function getGoyaBuildLabel() {
    return `${GOYA_BUILD_INFO.id} / ${GOYA_BUILD_INFO.label}`;
}

