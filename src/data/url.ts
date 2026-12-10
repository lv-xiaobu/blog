const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** 给站内根路径加上部署子路径，例如 '/projects' → '/blog/projects' */
export const url = (path: string) => `${base}${path}`;
