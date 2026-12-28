# Runbook: Vitrin does not receive or send events

## What people notice
A credential, badge or finished learning step does not appear, or another product does not hear about an exported résumé.

## Diagnosis
1. The consumer and the relay run, and say nothing about Kafka:
   ```bash
   kubectl logs -n vitrin -l app.kubernetes.io/component=consumer --tail=100
   kubectl logs -n vitrin -l app.kubernetes.io/component=relay --tail=100
   ```
2. Events waiting to leave: `SELECT count(*) FROM outbox_events WHERE published_at IS NULL;`
3. Lag of the group `vitrin-api`: `rpk group describe vitrin-api`.
4. `event_retry` in the consumer's log: Core refuses or does not answer; the event is tried again until it works.
   `event_unreadable`: the event does not follow its contract and is passed over.

## Mitigation
Restart the one that stopped. Nothing is lost: events wait in the outbox or in Kafka, and an event that comes twice changes nothing.

Requests to erase a person come the same way, so do not leave the consumer off.
