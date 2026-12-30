# Review a suspended Flux release

From the repository root, choose the target namespace, the GitRepository name,
the service account and the name of the existing Kubernetes Secret.

```sh
python3 deploy/cloud/run.py flux \
  --namespace review \
  --source vitrin-source \
  --service-account release-review \
  --values-ref vitrin-values \
  --output "$HOME/vitrin-release.json"
```

`--values-ref` accepts a Kubernetes Secret name as a lowercase DNS label of up to
63 characters. The original `--values-secret` spelling has the same effect. The manifest references the `values.yaml` key in that Secret.
Never pass credentials, file contents or a path here. The command generates
JSON locally without reading or logging credentials, contacting a cluster or
changing a release.

Choose a new filename in an existing writable directory on a file system that
supports hard links. The writer creates the complete file with mode `0600` on
POSIX and leaves standard output empty. It refuses existing paths, including
symbolic links. Choose another filename to compare revisions. File permissions
apply locally and do not control access to a copy checked into Git.

For a pipeline, omit `--output`. Standard output contains only the manifest.

```sh
python3 deploy/cloud/run.py flux \
  --namespace review --source vitrin-source \
  --service-account release-review --values-ref vitrin-values \
  | python3 -m json.tool
```

Check the chart path, namespace, service account and Secret reference before
reviewing the file with your team. The generated HelmRelease has
`spec.suspend` set to `true`.
