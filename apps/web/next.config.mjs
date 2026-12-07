export default {
  reactStrictMode: true,
  transpilePackages: ["@mandiyaar/shared"],
  async redirects() { return [{ source: "/", destination: "/en", permanent: false }]; },
};
