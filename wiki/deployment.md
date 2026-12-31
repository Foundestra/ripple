# Deployment

Hosted Ripple is one Cloud Run service with two containers: Ripple (ingress) and an OTel mock sidecar. Terraform lives in `infra/terraform`. Operator steps are in `infra/README.md`. Plans and applies run from a deployer machine via `infra/scripts/deploy.sh`. GitHub Actions later rolls images.

## Cloud Run shape

From Terraform and `infra/README.md`:

- Service name default `ripple`, region default `us-central1`
- Ingress container port 8080; mock on 9091
- CPU always allocated (`cpu_idle = false`) because analysis continues after the webhook `202`
- Default min and max instances: 1, because the analysis feed is in memory
- Public invoker so GitHub can reach `/webhook/github`
- Secrets from Secret Manager: Gemini API key, webhook secret, GitHub App private key or token
- Images in Artifact Registry, tagged with git SHA
- Graph refresh in Terraform: 15 seconds
- Uptime check uses `/api/status`; probes use `/healthz`

The dashboard is on the same public service as the webhook. `infra/README.md` calls that acceptable for a demo and recommends IAP on a second service for production.

Cloud Run injects `PORT`. Local default remains 4000. The Dockerfile `EXPOSE 4000` is the local image port.

## GitHub Actions

`.github/workflows/deploy.yml`:

1. `npm test`
2. Workload Identity Federation (`google-github-actions/auth`)
3. `docker build` / `docker push` to Artifact Registry
4. `gcloud run services update` for containers `ripple` and `otel-mock`
5. Smoke test `GET /api/status`

Deploy runs only on the default branch when `vars.GCP_WIF_PROVIDER` is set. `infra/README.md` says "push to main"; the repository default branch is `master`.

`.github/workflows/infra.yml` validates Terraform on infra PRs. It does not plan or apply.

## 2026-11-22 deploy failure

After merge of PR #9 (`2b412dd`), workflow run [44995645386](https://github.com/Foundestra/ripple/actions/runs/44995645386) failed in job `deploy`. Tests passed. Image build succeeded. `docker push` to `us-central1-docker.pkg.dev/.../ripple-images/ripple` failed with:

```text
error from registry: This API method requires billing to be enabled.
```

Cloud Run rollout and the smoke test were skipped. No later deploy workflow run appears in the Actions history fetched for this wiki (newest runs are 2026-11-22). Whether billing is enabled now is **uncertain**.

## Local vs hosted gaps

- Prometheus adapter sends no Google OAuth token, so Managed Prometheus is not a drop-in `PROMETHEUS_URL` yet (`infra/README.md`).
- `infra/README.md` says unsigned or mis-signed webhooks get `401`. Code returns `401` only when a secret is configured and the signature is missing or wrong. Empty `GITHUB_WEBHOOK_SECRET` accepts unsigned deliveries and logs a warning.
- Terraform state is described as living in GCS bucket `<project>-ripple-tfstate`. This wiki does not include secret values, tokens, or state contents.

Do not commit `.env`, private keys, `terraform.tfvars`, or generated App credentials. `.gitignore` and `infra/README.md` list those paths.
