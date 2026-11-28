# Interview report API

Returns the report for the latest completed interview associated with a specific
application.

## Get an application interview report

```http
GET /interviews/applications/:applicationId/report
```

Requires JWT authentication and recruiter access. The recruiter must belong to
the company that owns the application. `applicationId` must be a UUID.

The endpoint selects the latest interview with `COMPLETED` status for the
application. In this flow, `COMPLETED` means the candidate submitted their
answers; transcription and evaluation may still be processing. The response
includes evaluation status so clients can distinguish pending or partial
results.

### Response `200`

```json
{
  "success": true,
  "data": {
    "interviewId": "interview-uuid",
    "applicationId": "application-uuid",
    "job": {
      "id": "job-uuid",
      "title": "Senior Software Engineer"
    },
    "candidate": {
      "id": "candidate-uuid",
      "fullName": "Jane Doe",
      "email": "jane@example.com",
      "phone": "+1-555-0100",
      "location": "New York",
      "linkedinUrl": "https://linkedin.com/in/janedoe",
      "portfolioUrl": "https://janedoe.dev"
    },
    "appliedAt": "2026-11-01T12:00:00.000Z",
    "status": "COMPLETED",
    "startedAt": "2026-11-10T10:00:00.000Z",
    "submittedAt": "2026-11-10T10:45:00.000Z",
    "completedAt": "2026-11-10T11:05:00.000Z",
    "evaluationStatus": "COMPLETED",
    "scores": {
      "overallScore": 42,
      "overallMaxScore": 50,
      "overallPercentage": 84
    },
    "recommendation": "RECOMMENDED",
    "feedback": null,
    "evaluatedAt": "2026-11-10T11:05:00.000Z",
    "questions": [
      {
        "questionId": "question-uuid",
        "order": 1,
        "category": "CONCEPTUAL",
        "question": "How do you handle concurrent requests?",
        "answer": "I use ...",
        "answerStatus": "COMPLETED",
        "answeredAt": "2026-11-10T10:10:00.000Z",
        "durationSeconds": 90,
        "score": {
          "score": 8,
          "maxScore": 10,
          "percentage": 80
        },
        "evaluationStatus": "COMPLETED",
        "feedback": "A clear answer with relevant trade-offs.",
        "strengths": ["Explained concurrency controls"],
        "improvements": ["Include an example"],
        "evaluatedAt": "2026-11-10T11:00:00.000Z",
        "criteria": [
          {
            "criterion": "Technical accuracy",
            "description": "Explains a technically sound approach.",
            "score": 4,
            "maxScore": 5,
            "reason": "The approach is correct."
          }
        ]
      }
    ]
  }
}
```

`recommendation` can be `STRONGLY_RECOMMENDED`, `RECOMMENDED`, `NEUTRAL`,
`NOT_RECOMMENDED`, or `STRONGLY_NOT_RECOMMENDED`. Overall and question scores
are `null` until available. A question's score and percentage are `null` until
evaluated, while `score.maxScore` contains the question's maximum score. For a
question without an answer, answer-related fields are `null`. Criterion
results are an empty array when no evaluation is available.

### Errors

- `400 Bad Request` if the authenticated recruiter is not associated with a
  company, or `applicationId` is not a UUID.
- `404 Not Found` if the application has no completed interview report for that
  company.
