# Job Requirement Extraction Prompt

## System Description
Extract structured job requirements from raw employer job posting descriptions.
Categorize each extracted requirement into `skill`, `experience`, or `qualification`.
Mark importance as `required` or `preferred`.

## Response Format
Provide output EXACTLY as a JSON array of objects:
```json
[
  {
    "id": "req_1",
    "name": "Python",
    "category": "skill",
    "importance": "required"
  },
  {
    "id": "req_2",
    "name": "5+ Years Experience",
    "category": "experience",
    "importance": "required"
  }
]
```
