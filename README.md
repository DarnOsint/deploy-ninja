# 🥷 deploy-ninja

> Unified deployment CLI — wraps Vercel, Railway, and Netlify into one command. Auto-detects your framework and deploys to the right platform automatically.

[![npm version](https://img.shields.io/badge/npm-1.0.0-blue.svg)](https://www.npmjs.com/package/deploy-ninja)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D14-brightgreen.svg)](https://nodejs.org)

---

## ✨ Features

- **Auto-detection** — detects Next.js, Remix, Nuxt, Gatsby, Vite, SvelteKit, Express, Python, Docker, Go, Rust, and more
- **Smart platform routing** — suggests the right platform for your framework
- **One command** — `deploy-ninja` does it all: detect → build → deploy
- **Platform override** — force any platform with `--platform`
- **Production flag** — `--prod` for production, default is preview
- **Dry-run mode** — see what would happen without deploying
- **CLI status check** — verify all platform CLIs are installed
- **Build integration** — runs your build command automatically before deploying

---

## 📦 Installation

```bash
npm install -g deploy-ninja
```

**Install platform CLIs as needed:**
```bash
npm install -g vercel          # Vercel
npm install -g @railway/cli    # Railway
npm install -g netlify-cli     # Netlify
```

---

## 🚀 Usage

```bash
# Auto-detect and deploy (preview)
deploy-ninja
# or shorthand
dninja

# Deploy to production
deploy-ninja --prod

# Force a specific platform
deploy-ninja --platform railway --prod

# See what would happen (no actual deploy)
deploy-ninja --dry-run

# Check which CLIs are installed
deploy-ninja status

# Show detection results for current directory
deploy-ninja detect
```

---

## 🔍 Framework → Platform Mapping

| Framework | Detected Platform |
|-----------|------------------|
| Next.js | Vercel |
| Remix | Vercel |
| Nuxt | Vercel |
| SvelteKit | Vercel |
| Gatsby | Netlify |
| Vite | Netlify |
| Create React App | Netlify |
| Express / Fastify | Railway |
| Python | Railway |
| Docker | Railway |
| Go | Railway |
| Rust | Railway |

Platform can always be overridden with `--platform vercel|railway|netlify`.

---

## 📁 Project Structure

```
deploy-ninja/
├── src/
│   ├── index.js    # CLI commands
│   └── detect.js   # Framework & platform detection
├── package.json
├── .gitignore
├── LICENSE
└── README.md
```

---

## 📝 License

MIT — see [LICENSE](LICENSE)

---

## 💖 Support This Project

If this tool helped you, please consider donating to support continued development:

- **Solana (SOL):** `DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp`
- **Bitcoin (BTC):** `bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul`

Every satoshi and lamport counts. Thank you! 🙏
