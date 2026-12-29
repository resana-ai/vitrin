# Resume Section Classification Prompt

## System Description
Classify unstructured or incoming candidate text into standard resume section taxonomy:
- `experience`: Work experience, employment history, internships
- `education`: Degrees, universities, schools, courses
- `skills`: Technical competencies, frameworks, tools
- `projects`: Open source projects, personal software products
- `certificates`: Professional accreditations and licenses
- `languages`: Spoken and written language proficiencies
- `basics`: Contact details, bio, headline

## Input Variables
- `text`: Candidate input paragraph or header snippet.

## Response Format
Respond ONLY with a JSON object:
```json
{
  "section": "experience",
  "confidence": 0.95
}
```
