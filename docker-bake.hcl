variable "TAG" { default = "dev" }
variable "REGISTRY" { default = "ghcr.io/resana-ai/vitrin" }

group "default" { targets = ["api", "web"] }

target "_python" {
  dockerfile = "deploy/docker/python.Dockerfile"
  platforms  = ["linux/amd64", "linux/arm64"]
  attest     = ["type=provenance,mode=max", "type=sbom"]
}

target "_next" {
  dockerfile = "deploy/docker/next.Dockerfile"
  platforms  = ["linux/amd64", "linux/arm64"]
  attest     = ["type=provenance,mode=max", "type=sbom"]
}

target "api" {
  inherits = ["_python"]
  args     = { APP = "api" }
  tags     = ["${REGISTRY}/api:${TAG}"]
}

target "web" {
  inherits = ["_next"]
  args     = { APP = "web" }
  tags     = ["${REGISTRY}/web:${TAG}"]
}
