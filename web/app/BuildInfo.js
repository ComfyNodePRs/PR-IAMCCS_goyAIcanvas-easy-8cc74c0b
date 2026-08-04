export const GOYA_BUILD_INFO = Object.freeze({
    id: 'GOYA-EASY-KLEIN-INPAINT-20260729-01',
    label: 'Easy Flux.2 Klein local inpaint crop 01',
    date: '2026-07-29',
    entrypoint: 'web/index.js -> web/IAMCCS_EasyFullNodeUI.js',
});

export function getGoyaBuildLabel() {
    return `${GOYA_BUILD_INFO.id} / ${GOYA_BUILD_INFO.label}`;
}
