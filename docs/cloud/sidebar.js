// The Cloud sidebar. craftcms/cloud syncs this file with its docs/ folder, so edit it there or here, like any Cloud page.
module.exports = {
  "/": [
    {
      title: "Introduction",
      collapsable: false,
      children: [
        "",
        "getting-started",
        "extension",
        "config",
      ],
    },
    {
      title: "Workflow",
      collapsable: false,
      children: [
        "deployment",
        "environments",
        "builds",
        "databases",
        "assets",
        "commands",
        "cron",
        "local-dev",
        "rebrand-assets",
        "launch-checklist",
      ],
    },
    {
      title: "Platform Info",
      collapsable: false,
      children: [
        "compatibility",
        "static-caching",
        "headless-apps",
        "esi",
        "request-signing",
        "quotas",
        "licensing",
        "backups",
        "regions",
        "domains",
        "routing",
        "plugin-development",
        "status",
        "cloudflare",
      ],
    },
    {
      title: "Collaboration",
      collapsable: false,
      children: [
        "project-management",
        "billing",
        "clients",
        "migrating",
        "private-packages",
      ],
    },
    {
      title: "Help",
      collapsable: false,
      children: [
        "diagnostics",
        "faq",
        "troubleshooting",
        "security",
      ],
    },
  ],
};
