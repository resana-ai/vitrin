# Unmocked HTTP Request to Invalid Host in Billing Unit Test Causes Test Failure

**Severity:** Medium
**Area:** Backend
**Evidence:**
- [apps/api/tests/unit/test_platform_and_workers.py#L71-L79](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/tests/unit/test_platform_and_workers.py#L71-L79):
  ```python
  client = BillingClient(base_url="http://invalid-billing-host:9999", timeout=0.1)
  entitled = await client.check_entitlement(uuid.uuid4(), "ai_tailor")
  assert entitled is True
  ```
- [packages/py-common/src/py_common/clients/billing.py#L43-L45](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/packages/py-common/src/py_common/clients/billing.py#L43-L45):
  ```python
  elif res.status_code in (402, 403):
      logger.warning("billing_entitlement_denied", tenant_id=str(tenant_id), feature=feature_key)
      return False
  ```

**Description:**
The unit test `test_billing_client_fallback` verifies that the `BillingClient` fails open (returns `True`) when the billing service is unreachable. However, the test issues a live HTTP request to `http://invalid-billing-host:9999`. In environments with transparent network proxies, corporate firewalls, or ISP DNS interception, requests to non-standard ports receive an HTTP 403 response ("Port 9999 not allowed for HTTP"). `BillingClient` checks `if res.status_code in (402, 403): return False`, causing `entitled` to evaluate to `False` and failing the test assertion.

**Impact:**
Causes deterministic unit test failure (`assert False is True`) across developer workstations and CI runners operating behind network filters or corporate proxies, despite the application logic being sound.

**Remediation:**
Use `respx` (which is already included in `pyproject.toml` dev dependencies) or `unittest.mock.patch` to explicitly simulate connection timeouts and unreachable states without performing real socket operations across the network.

**Related:**
- [docs/rules/engineering-handbook.md §9.1, §9.2](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
