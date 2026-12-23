// Every page is prerendered at build, so a page that cannot be rendered on the server stops the build.
// The pages under /kit need a server (a load that reads the address, a form action) and turn it off.
export const prerender = true;
