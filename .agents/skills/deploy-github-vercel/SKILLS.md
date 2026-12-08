---

name: deploy-github-vercel

description: Runs local build checks, pushes new changes to GitHub, and verifies the Vercel production deployment.

---

  

# Deploy to GitHub & Vercel

  

## Configuration

- **Destination Repo:** `[https://github.com/hazlamwoo/MEOWIIUM.git](https://github.com/hazlamwoo/MEOWIIUM.git)`
- **Target Branch:** `main`

  

## Execution Protocol

  

1. **Pre-Flight Check**
    - Run `git status` to inspect modified and untracked files.
    - Ensure no `.env` or secret files are staged.
    - Run the project build/lint command (e.g., `npm run build`) to confirm zero compilation errors.

  

2. **Commit & Push to GitHub**
    - Verify the remote URL matches `[https://github.com/hazlamwoo/MEOWIIUM.git](https://github.com/hazlamwoo/MEOWIIUM.git)` via `git remote -v`.
    - Stage changes with `git add .`.
    - Generate a clear conventional commit message (e.g., `feat: ...`, `fix: ...`) and run `git commit -m "<message>"`.
    - Push to GitHub with `git push origin main`.

  

3. **Verify Vercel Deployment**
    - Using the **Vercel MCP plugin**, monitor the newly triggered deployment for this commit.
    - If auto-deploy is not linked, trigger a manual deployment via the Vercel MCP plugin or `vercel --prod`.
    - Wait until the deployment state is `READY`. If it fails (`ERROR`), fetch the build logs via the Vercel MCP plugin and report the exact failing file and line.

  

## Exit Criteria

- Local working tree is clean (`git status` shows nothing to commit).
- Latest commit hash is live on `[https://github.com/hazlamwoo/MEOWIIUM.git](https://github.com/hazlamwoo/MEOWIIUM.git)`.
- Vercel production URL returns status `READY`.