{{/* Prefer a component pin, then the shared source image's pin, then the legacy tag. */}}
{{- define "vitrin.workloadImage" -}}
{{- $cfg := .root.Values.image -}}
{{- $pins := $cfg.digests | default dict -}}
{{- $image := default .component .image -}}
{{- $digest := default (get $pins $image) (get $pins .component) -}}
{{- $repo := printf "%s/%s/%s" $cfg.registry $cfg.repository $image -}}
{{- if $digest -}}
  {{- if not (regexMatch "^sha256:[0-9a-f]{64}$" $digest) -}}
    {{- fail (printf "Invalid image digest for %s" .component) -}}
  {{- end -}}
  {{- printf "%s@%s" $repo $digest -}}
{{- else -}}
  {{- if $cfg.requireDigests -}}
    {{- fail (printf "image.requireDigests: missing image digest for %s" .component) -}}
  {{- end -}}
  {{- printf "%s:%s" $repo ($cfg.tag | default .root.Chart.AppVersion) -}}
{{- end -}}
{{- end -}}

{{/*
Expand the name of the chart.
*/}}
{{- define "vitrin.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "vitrin.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "vitrin.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "vitrin.labels" -}}
helm.sh/chart: {{ include "vitrin.chart" . }}
app.kubernetes.io/name: {{ include "vitrin.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
resana.ai/product: vitrin
{{- end }}

{{/*
resana-service library chart helper fallbacks (per Handbook §11)
*/}}
{{- define "resana-service.name" -}}
{{- include "vitrin.name" . }}
{{- end }}

{{- define "resana-service.fullname" -}}
{{- include "vitrin.fullname" . }}
{{- end }}

{{- define "resana-service.chart" -}}
{{- include "vitrin.chart" . }}
{{- end }}

{{- define "resana-service.labels" -}}
{{- include "vitrin.labels" . }}
{{- end }}

{{- define "resana-service.selectorLabels" -}}
app.kubernetes.io/name: {{ include "vitrin.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
