// the full address of a file in public/assets, also when the game lives in a subfolder of a site
export const asset = (path: string) => new URL(`${import.meta.env.BASE_URL}assets/${path}`, document.baseURI).href;
