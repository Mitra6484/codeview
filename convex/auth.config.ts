export default {
  providers: [
    {
      domain:
        process.env.CLERK_JWT_ISSUER_DOMAIN ||
        "https://daring-weasel-31.clerk.accounts.dev/",
      applicationID: "convex",
    },
  ],
};
