terraform {
  required_version = ">= 1.10, < 2"
  required_providers {
    helm = {
      source  = "hashicorp/helm"
      version = "3.3.0"
    }
  }
}

locals {
  release = yamldecode(file("${path.module}/chart/Chart.yaml")).name
  target  = jsondecode(file("${path.module}/target.json"))
}

# This root only reads the staged chart. A plan never owns a cluster release.
data "helm_template" "preview" {
  name              = local.release
  kube_version      = local.target.kube_version
  chart             = abspath("${path.module}/chart")
  namespace         = local.target.namespace
  dependency_update = false
  validate          = false
  include_crds      = true
  skip_tests        = true
  values            = [file("${path.module}/values.yaml")]

  lifecycle {
    precondition {
      condition     = local.release == local.target.chart
      error_message = "The staged chart belongs to another product."
    }
    postcondition {
      condition     = length(regexall("(?m)^kind: +(Deployment|Rollout|StatefulSet)\\s*$", self.manifest)) > 0
      error_message = "This configuration has no application workload."
    }
  }
}

locals {
  kinds = [for item in regexall("(?m)^kind: +([a-zA-Z0-9.-]+)\\s*$", data.helm_template.preview.manifest) : item[0]]
}

output "inventory" {
  description = "Resource counts from the actual Helm render. The private manifest stays in the temporary directory."
  value = {
    chart     = local.release
    namespace = local.target.namespace
    total     = length(local.kinds)
    kinds     = { for k in distinct(local.kinds) : k => length([for value in local.kinds : value if value == k]) }
  }
}
