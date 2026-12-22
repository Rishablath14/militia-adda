# Release checklist

1. Run npm ci and npm test in a clean checkout. Run the previous-release upgrade check from the testing guide.
2. Export a private backup on the current site. Record the live URL and keep a copy of the previous deploy.
3. When authorised to publish, use the militia-adda repository root. For Netlify connect the existing site, keep its HTTPS domain and use netlify.toml with npm run build and dist. A manual deploy uses the contents of dist only.
4. Test a preview with synthetic data. After deploying, finish any active match, close old tabs and installed windows, reopen online and wait for offline readiness. Verify the roster and history, then reload offline and try both modes.
5. If checks fail, preserve local data and revert the site deploy. Do not clear browser storage. Reopen online to install the restored worker.

GitHub Actions only tests. Connecting Netlify can enable deployments independently.
