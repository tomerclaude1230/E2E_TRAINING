/*
 * Study draft. Add internal DriveNets/ACO sources to the sources arrays when available.
 *
 * Content conventions
 * - Overview / E2E dots: 12 words or fewer each.
 * - Definitions: one line each.
 * - Commands: generic examples only; placeholders look like <leaf-1>, <token>, <db-name>.
 * - A text item ending in "[verify]" renders a "verify with DEV team" tag.
 *
 * Loaded as a classic script (not an ES module) so index.html also works
 * when opened by double-click (file://). SITE is a global constant.
 */
const SITE = {
  jobSummary: {
    role: "ACO QA E2E Engineer",
    division: "DriveNets — DN-AI division",
    summary:
      "End-to-end (E2E) quality assurance for ACO, the DriveNets AI Cluster Orchestrator. ACO provisions, validates and operates AI GPU clusters and their network fabric, from Day-0 bring-up to Day-2 operations. You prove that a user action travels correctly through the UI and API, the database and the real fabric.",
    whatYouDo: [
      "Design E2E test scenarios directly from product requirements.",
      "Test the UI, REST APIs, database workflows and real infrastructure.",
      "Validate fabric connectivity, routing and performance.",
      "Run AI/HPC benchmarks and compare results to baselines.",
      "Validate telemetry against actual device state.",
      "Regression-test upgrades and write clear QA reports."
    ],
    whatYouNeed: [
      "Testing experience and test design from requirements.",
      "CCNP-level networking: BGP, VLAN, VXLAN, EVPN.",
      "AI fabric networking: Clos, RoCEv2, PFC/ECN, DCQCN.",
      "GPU cluster workloads and benchmarks.",
      "Solid Linux skills.",
      "Daily use of AI agents and MCP (Model Context Protocol)."
    ],
    niceToHave: [
      "Test automation: Python, pytest, Playwright.",
      "Kubernetes, Helm and Argo CD.",
      "SQL and PostgreSQL.",
      "NOS and observability tools: SONiC, Prometheus, Grafana, Spirent/Ixia."
    ],
    studyPath: [
      "linux", "clos", "bgp", "evpn", "vxlan", "rdma", "nccl", "benchmarking",
      "gnmi", "telemetry", "apstra", "rest-api", "postgresql", "docker",
      "pytest", "playwright", "kubernetes", "vscode", "ai-agents", "use-cases"
    ],
    /* E2E flow: user action in the UI/API down to the fabric, then the verified result */
    e2ePath: [
      "pytest", "apstra", "rest-api", "postgresql", "evpn", "bgp", "vxlan", "clos", "gnmi", "telemetry"
    ]
  },

  tabs: [
    /* ------------------------------------------------------------ 1 */
    {
      id: "job",
      type: "job",
      title: "Job & Role",
      accent: "#38bdf8",
      category: "Role",
      purpose: "What the role is, what it needs, and the order to study it."
    },

    /* ------------------------------------------------------------ 2 */
    {
      id: "pytest",
      title: "pytest",
      accent: "#22d3ee",
      category: "Testing",
      purpose: "Python test framework for readable, data-driven E2E tests.",
      overview: [
        "pytest drives API, DB and Kubernetes checks; Playwright drives the UI.",
        "One test can join an action, UI check and backend check.",
        "Async ACO jobs must be polled until they finish, not assumed done.",
        "Every test must clean up what it creates.",
        "Fixtures provide shared setup and teardown for tests.",
        "Markers tag tests for selection, skipping, or expected failure."
      ],
      definitions: [
        { term: "Fixture", def: "Function that prepares a resource for a test and cleans it up after." },
        { term: "Scope", def: "How long a fixture lives: function (default), class, module, package or session." },
        { term: "conftest.py", def: "File where shared fixtures and hooks live; pytest loads it automatically." },
        { term: "teardown", def: "Cleanup code that runs after a test; removes what the test created." },
        { term: "parametrize", def: "@pytest.mark.parametrize runs a test once per set of arguments." },
        { term: "pytest.mark", def: "Decorator label such as smoke or api, used to select (-m) or skip tests." },
        { term: "AAA", def: "Arrange-Act-Assert: prepare data, do one action, check the result." },
        { term: "Async job", def: "Long-running ACO task that returns a job ID and finishes later." },
        { term: "Idempotent", def: "Repeating the same call gives the same final state, with no duplicates." },
        { term: "Reports", def: "pytest-html (single HTML file) or Allure (steps, attachments, history)." }
      ],
      commands: [
        {
          title: "Run and select tests",
          code: `pytest -v                          # verbose: one line per test
pytest -k "bgp and not slow"       # select by name expression
pytest -m smoke                    # only tests marked @pytest.mark.smoke
pytest -x --lf                     # stop on first failure, rerun last failures
pytest --html=report.html --self-contained-html
pytest --alluredir=allure-results  # then: allure serve allure-results`
        },
        {
          title: "Session fixture in conftest.py",
          code: `import pytest, requests

@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers["Authorization"] = "Bearer <token>"
    yield s              # tests run here
    s.close()            # teardown after the whole session`
        },
        {
          title: "parametrize + Arrange-Act-Assert",
          code: `import pytest

@pytest.mark.parametrize("vni", [10010, 10020])
def test_vni_created(api, vni):
    # Arrange
    body = {"vni": vni, "name": f"tenant-{vni}"}
    # Act
    r = api.post("https://<aco-host>/api/<resource>", json=body, timeout=10)
    # Assert
    assert r.status_code == 201`
        },
        {
          title: "Selection and stop rules",
          code: `pytest -k "qos" -v                  # run tests whose name matches qos
pytest -m "api and not ui"          # API tests only, skip browser tests
pytest --maxfail=1 -x               # stop at the first failure`
        },
        {
          title: "Register markers (pytest.ini)",
          code: `[pytest]
markers =
    smoke: fast health checks
    fabric: needs the real fabric
addopts = -ra --strict-markers`
        }
      ],
      diagramId: "pytest-pyramid",
      diagramCaption: "Test pyramid: many fast unit tests, fewer component/API tests, few slow E2E tests.",
      e2e: [
        "Layer: backend and cross-layer glue across the E2E chain.",
        "Checks that the UI action, DB row and fabric state agree.",
        "Session fixtures hold API clients, DB connections, gNMI targets.",
        "One report collects evidence from every layer."
      ],
      checklist: [
        "Each test cleans up the resources it created",
        "Async jobs are polled with a timeout",
        "DB state is checked before and after cleanup",
        "Kubernetes pods are ready before tests start"
      ],
      sources: [
        { title: "pytest documentation", url: "https://docs.pytest.org/en/stable/" },
        { title: "pytest: how to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html" },
        { title: "pytest: parametrizing tests", url: "https://docs.pytest.org/en/stable/how-to/parametrize.html" },
        { title: "pytest-html", url: "https://pytest-html.readthedocs.io/en/latest/" },
        { title: "Allure Report for pytest", url: "https://allurereport.org/docs/pytest/" }
      ]
    },

    /* ------------------------------------------------------------ 3 */
    {
      id: "playwright",
      title: "Playwright UI",
      accent: "#a3e635",
      category: "Testing",
      purpose: "Automate the web UI so each test checks the same action a user takes.",
      overview: [
        "Browser automation drives the real web UI.",
        "Locators find elements by role, label or text.",
        "Auto-waiting retries actions until elements are ready.",
        "Traces and screenshots capture evidence on failure.",
        "pytest-playwright pairs browser tests with pytest fixtures."
      ],
      definitions: [
        { term: "Locator", def: "Reference to an element that Playwright finds again before each action." },
        { term: "get_by_role", def: "Finds elements by accessible role and name, for example a Save button." },
        { term: "Auto-waiting", def: "Actions wait until the element is visible, enabled and stable." },
        { term: "expect", def: "Assertion that retries until the condition holds or times out." },
        { term: "Browser context", def: "Isolated session with its own cookies and storage, like a fresh profile." },
        { term: "Storage state", def: "Saved login cookies and storage, reused so tests skip the login step." },
        { term: "Trace", def: "Recorded actions, DOM snapshots and network calls for debugging a failure." },
        { term: "Headless", def: "Runs the browser without a visible window, typical for CI runs." }
      ],
      commands: [
        {
          title: "Install and run",
          code: `pip install pytest-playwright
playwright install chromium
pytest --browser chromium -m ui -v`
        },
        {
          title: "Evidence on failure",
          code: `pytest --tracing retain-on-failure --screenshot only-on-failure
playwright show-trace <trace.zip>        # open the recorded trace`
        },
        {
          title: "Login test with locators and expect",
          code: `from playwright.sync_api import expect

def test_login(page):
    page.goto("https://<ui-host>/login")
    page.get_by_label("Username").fill("<user>")
    page.get_by_label("Password").fill("<password>")
    page.get_by_role("button", name="Sign in").click()
    expect(page.get_by_role("heading", name="Dashboard")).to_be_visible()`
        }
      ],
      diagramId: "playwright-flow",
      diagramCaption: "A pytest test drives the browser through locators, then expect checks the result. Failures keep a trace and screenshot.",
      e2e: [
        "Layer: UI, the first layer of the E2E chain.",
        "Runs the action a user takes in the browser.",
        "Then pytest checks the API, database and fabric state.",
        "Failures keep a trace and screenshot as evidence."
      ],
      checklist: [
        "Login, form submit and reload keep the expected state",
        "Status badges and tables match API and DB values",
        "Error banners appear for invalid input",
        "Role-based access hides restricted actions"
      ],
      sources: [
        { title: "Playwright for Python: intro", url: "https://playwright.dev/python/docs/intro" },
        { title: "Playwright: locators", url: "https://playwright.dev/python/docs/locators" },
        { title: "Playwright: auto-waiting (actionability)", url: "https://playwright.dev/python/docs/actionability" },
        { title: "Playwright: trace viewer", url: "https://playwright.dev/python/docs/trace-viewer" },
        { title: "Playwright: test runners (pytest-playwright)", url: "https://playwright.dev/python/docs/test-runners" }
      ]
    },

    {
      id: "docker",
      title: "Docker & Testcontainers",
      accent: "#3b82f6",
      category: "Tooling",
      purpose: "Run test dependencies in disposable containers for repeatable runs.",
      overview: [
        "An image is a template; a container is a running image.",
        "Volumes keep data; networks let containers reach each other.",
        "Compose starts a multi-container stack from one YAML file.",
        "Testcontainers starts containers from test code, then removes them.",
        "Pin image tags or digests to match the DEV version.",
        "Ephemeral databases give every run a clean, known state."
      ],
      definitions: [
        { term: "Image", def: "Read-only, layered template for a container (e.g. postgres:<version>)." },
        { term: "Container", def: "Isolated running process started from an image." },
        { term: "Volume", def: "Storage managed by Docker that survives container removal." },
        { term: "Network", def: "Virtual network; containers on it resolve each other by name." },
        { term: "Docker Compose", def: "Tool that defines and runs multi-container apps from compose.yaml." },
        { term: "Tag", def: "Human-readable image version label; can be moved to new content." },
        { term: "Digest", def: "sha256 hash of an image; immutable, so it pins exact content." },
        { term: "Testcontainers", def: "Library that starts throwaway containers from inside tests." },
        { term: "Ephemeral DB", def: "Database created for one test run and destroyed after it." }
      ],
      commands: [
        {
          title: "Docker basics",
          code: `docker pull postgres:<version>
docker run -d --name pg-test -e POSTGRES_PASSWORD=<password> -p 5432:5432 postgres:<version>
docker ps -a                       # running and stopped containers
docker logs -f pg-test             # follow logs
docker exec -it pg-test psql -U postgres
docker rm -f pg-test               # stop and remove
docker image inspect --format '{{index .RepoDigests 0}}' postgres:<version>`
        },
        {
          title: "Compose file pinned to a digest",
          code: `# compose.yaml
services:
  db:
    image: postgres:<version>@sha256:<digest>   # same as DEV
    environment:
      POSTGRES_PASSWORD: <password>
    volumes: [pgdata:/var/lib/postgresql/data]
  mock-api:
    image: <registry>/<mock-image>:<tag>
    depends_on: [db]
volumes:
  pgdata:`
        },
        {
          title: "Compose lifecycle",
          code: `docker compose up -d
docker compose ps
docker compose logs db
docker compose down -v             # -v also removes volumes`
        },
        {
          title: "Testcontainers (Python)",
          code: `import pytest, psycopg
from testcontainers.postgres import PostgresContainer

@pytest.fixture(scope="session")
def pg_url():
    with PostgresContainer("postgres:<version>", driver=None) as pg:
        yield pg.get_connection_url()   # removed on exit

def test_db_ready(pg_url):
    with psycopg.connect(pg_url) as conn:
        assert conn.execute("SELECT 1").fetchone()[0] == 1`
        }
      ],
      diagramId: "docker-network",
      diagramCaption: "One host, one Docker network: the app, PostgreSQL and a mock API reach each other by name.",
      e2e: [
        "Layer: test environment underneath the E2E chain.",
        "Runs PostgreSQL and mock services for API and DB tests.",
        "Matching DEV image versions avoids false passes and failures.",
        "Real fabric tests still need real devices."
      ],
      checklist: [
        "Image tags or digests match the DEV environment",
        "Containers and volumes removed after the run",
        "Test data seeded the same way every run",
        "Container logs saved when a test fails"
      ],
      sources: [
        { title: "Docker: get started", url: "https://docs.docker.com/get-started/" },
        { title: "Docker Compose", url: "https://docs.docker.com/compose/" },
        { title: "Testcontainers", url: "https://testcontainers.com/" },
        { title: "testcontainers-python", url: "https://testcontainers-python.readthedocs.io/en/latest/" }
      ]
    },

    /* ------------------------------------------------------------ 4 */
    {
      id: "rest-api",
      title: "REST API",
      accent: "#a78bfa",
      category: "Testing",
      purpose: "Test ACO through its HTTP API: requests, responses and contracts.",
      overview: [
        "Resources are URLs; HTTP methods say what to do.",
        "Status codes signal success, client error, or server error.",
        "The OpenAPI spec is the source of truth for contracts.",
        "Validate bodies against JSON Schema, not just status codes.",
        "Test negative cases: bad input, no auth, missing objects.",
        "Idempotent calls give the same result when repeated."
      ],
      definitions: [
        { term: "REST", def: "Representational State Transfer: resources at URLs, changed with HTTP methods." },
        { term: "HTTP methods", def: "GET read, POST create, PUT replace, PATCH partial update, DELETE remove." },
        { term: "Status code", def: "2xx success, 4xx client error, 5xx server error." },
        { term: "JSON", def: "JavaScript Object Notation: the text format of request and response bodies." },
        { term: "OpenAPI", def: "Machine-readable API spec: paths, parameters, bodies and responses." },
        { term: "JSON Schema", def: "Rules that describe valid JSON: types, required fields, allowed values." },
        { term: "Bearer token", def: "Auth token sent in the Authorization header of each request." },
        { term: "Idempotency", def: "Repeating the same request leaves the same final state (GET, PUT, DELETE)." },
        { term: "requests", def: "Popular Python HTTP client library used in API tests." }
      ],
      commands: [
        {
          title: "GET with requests",
          code: `import requests

BASE = "https://<aco-host>/api/<version>"
H = {"Authorization": "Bearer <token>", "Accept": "application/json"}

r = requests.get(f"{BASE}/<resource>", headers=H, timeout=10)
assert r.status_code == 200
items = r.json()`
        },
        {
          title: "Validate against JSON Schema",
          code: `from jsonschema import validate

schema = {
    "type": "object",
    "required": ["id", "name", "state"],
    "properties": {
        "id": {"type": "string"},
        "state": {"enum": ["pending", "active", "error"]},
    },
}
validate(instance=r.json(), schema=schema)   # raises on mismatch`
        },
        {
          title: "Negative cases",
          code: `# no token -> 401
assert requests.get(f"{BASE}/<resource>", timeout=10).status_code == 401
# invalid body -> 400 or 422
bad = requests.post(f"{BASE}/<resource>", json={"name": ""}, headers=H, timeout=10)
assert bad.status_code in (400, 422)
# unknown id -> 404
assert requests.get(f"{BASE}/<resource>/<missing-id>", headers=H, timeout=10).status_code == 404`
        },
        {
          title: "curl and status code cheat sheet",
          code: `curl -s -H "Authorization: Bearer <token>" https://<aco-host>/api/<version>/<resource> | python -m json.tool

200 OK          201 Created       204 No Content
400 Bad Request 401 Unauthorized  403 Forbidden   404 Not Found
409 Conflict    422 Unprocessable 500 Server Error 503 Unavailable`
        }
      ],
      diagramId: "rest-sequence",
      diagramCaption: "Request/response sequence: client → API → database and back.",
      e2e: [
        "Layer: entry point; the action that starts the flow.",
        "UI actions usually call the same REST endpoints underneath.",
        "Log request IDs and timestamps to correlate DB and fabric.",
        "Next: verify PostgreSQL rows, then device state via gNMI."
      ],
      checklist: [
        "Status code and response body both checked",
        "Response validated against the OpenAPI / JSON Schema",
        "Negative cases covered: 400, 401, 403, 404, 409",
        "Repeated PUT/DELETE gives the same final state",
        "Request ID and timestamp logged for correlation"
      ],
      sources: [
        { title: "MDN: HTTP request methods", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods" },
        { title: "MDN: HTTP response status codes", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status" },
        { title: "OpenAPI Specification", url: "https://spec.openapis.org/oas/latest.html" },
        { title: "JSON Schema: learn", url: "https://json-schema.org/learn" },
        { title: "Requests documentation", url: "https://requests.readthedocs.io/en/latest/" }
      ]
    },

    /* ------------------------------------------------------------ 5 */
    {
      id: "postgresql",
      title: "PostgreSQL",
      accent: "#34d399",
      category: "Platform",
      purpose: "Verify that ACO actions wrote the expected rows in its database.",
      overview: [
        "Schemas group tables; tables hold rows of typed columns.",
        "Primary keys identify rows; foreign keys link tables.",
        "psycopg 3 is the Python driver for tests.",
        "Verification queries are read-only; never change product data.",
        "Transactions group changes; ROLLBACK undoes them.",
        "Timestamps link database rows to the API action time."
      ],
      definitions: [
        { term: "Schema", def: "Named namespace inside a database that groups tables (default: public)." },
        { term: "Table", def: "Set of rows with the same typed columns." },
        { term: "Primary key (PK)", def: "Column(s) that uniquely identify each row." },
        { term: "Foreign key (FK)", def: "Column that must match a primary key in another table." },
        { term: "psycopg 3", def: "PostgreSQL driver for Python (package name: psycopg)." },
        { term: "Transaction", def: "Group of statements that commit together or roll back together." },
        { term: "Read-only query", def: "SELECT that inspects data without changing it." },
        { term: "TRUNCATE", def: "Fast delete of all rows; use only on test databases." },
        { term: "timestamptz", def: "Timestamp with time zone; compare in UTC to avoid offsets." },
        { term: "psql", def: "PostgreSQL interactive command-line client." }
      ],
      commands: [
        {
          title: "psql: explore",
          code: `psql "postgresql://<user>@<db-host>:5432/<db-name>"
\\dn                       -- list schemas
\\dt <schema>.*            -- list tables in a schema
\\d <schema>.<table>       -- columns, keys, indexes`
        },
        {
          title: "Verification query",
          code: `SELECT id, name, state, updated_at
FROM <schema>.<table>
WHERE name = %s
  AND updated_at >= %s          -- time of the API action
ORDER BY updated_at DESC
LIMIT 1;`
        },
        {
          title: "psycopg 3 read-only check",
          code: `import psycopg
from psycopg.rows import dict_row

with psycopg.connect("<dsn>", row_factory=dict_row) as conn:
    conn.read_only = True              # verification only
    row = conn.execute(
        "SELECT state, updated_at FROM <schema>.<table> WHERE id = %s",
        (obj_id,),
    ).fetchone()

assert row and row["state"] == "<expected-state>"`
        },
        {
          title: "Reset test data (test DB only)",
          code: `BEGIN;
TRUNCATE <schema>.<table> RESTART IDENTITY CASCADE;
INSERT INTO <schema>.<table> (name, state) VALUES ('seed-1', 'active');
COMMIT;                          -- or ROLLBACK; to undo`
        }
      ],
      diagramId: "postgres-er",
      diagramCaption: "Example practice schema with primary and foreign keys. Real ACO tables differ.",
      e2e: [
        "Layer: persistence, between ACO and the fabric.",
        "After an API call, ACO stores intent and state here.",
        "Query by object ID and a time window after the action.",
        "Then confirm the fabric agrees using gNMI."
      ],
      checklist: [
        "Queries are read-only on shared environments",
        "Expected row found with correct values and state",
        "Foreign keys point to existing parent rows",
        "updated_at is after the API action time",
        "Test database reset between tests"
      ],
      sources: [
        { title: "PostgreSQL documentation", url: "https://www.postgresql.org/docs/current/" },
        { title: "PostgreSQL: schemas", url: "https://www.postgresql.org/docs/current/ddl-schemas.html" },
        { title: "PostgreSQL tutorial: transactions", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html" },
        { title: "psycopg 3 documentation", url: "https://www.psycopg.org/psycopg3/docs/" }
      ]
    },

    /* ------------------------------------------------------------ 6 */
    {
      id: "gnmi",
      title: "gNMI",
      accent: "#f59e0b",
      category: "Networking",
      purpose: "Read, write and stream device state through a model-driven gRPC API.",
      overview: [
        "gNMI = gRPC Network Management Interface, from OpenConfig.",
        "Four RPCs: Capabilities, Get, Set, Subscribe.",
        "Data paths come from YANG models, often OpenConfig.",
        "Subscribe modes: ONCE, POLL, STREAM (sample or on-change).",
        "Use TLS outside the lab; insecure only for local testing.",
        "pygnmi is a common Python client for tests."
      ],
      definitions: [
        { term: "gRPC", def: "Google Remote Procedure Call: fast RPC framework over HTTP/2 with protobuf." },
        { term: "YANG", def: "Data modeling language that defines device config and state trees." },
        { term: "OpenConfig", def: "Vendor-neutral YANG models from network operators." },
        { term: "Path", def: "Address of data in the model, e.g. /interfaces/interface[name=<if>]/state." },
        { term: "Capabilities", def: "RPC that lists supported models, versions and encodings." },
        { term: "Get", def: "RPC that reads a snapshot of data at one or more paths." },
        { term: "Set", def: "RPC that updates, replaces or deletes config, atomically." },
        { term: "Subscribe", def: "RPC for telemetry: ONCE, POLL on request, or STREAM continuously." },
        { term: "TLS", def: "Transport Layer Security: encrypts and authenticates the gRPC channel." },
        { term: "pygnmi", def: "Python gNMI client library used to script Get, Set and Subscribe." }
      ],
      commands: [
        {
          title: "gnmic CLI (lab, insecure TLS skip)",
          code: `gnmic -a <leaf-1>:<port> -u <user> -p <password> --skip-verify capabilities
gnmic -a <leaf-1>:<port> -u <user> -p <password> --skip-verify get --path "/interfaces/interface[name=<if-name>]/state/oper-status"
gnmic -a <leaf-1>:<port> -u <user> -p <password> --skip-verify subscribe --mode stream --stream-mode sample --sample-interval 10s --path "/interfaces/interface/state/counters"`
        },
        {
          title: "pygnmi Capabilities + Get (TLS)",
          code: `from pygnmi.client import gNMIclient

target = ("<leaf-1>", <port>)
with gNMIclient(target=target, username="<user>", password="<password>",
                path_cert="<ca.pem>") as gc:     # insecure=True only in a lab
    caps = gc.capabilities()
    res = gc.get(path=[
        "/network-instances/network-instance/protocols/protocol"
        "/bgp/neighbors/neighbor/state/session-state"])`
        },
        {
          title: "pygnmi Set and Subscribe",
          code: `# Set (lab only): change an interface description
gc.set(update=[("/interfaces/interface[name=<if-name>]/config",
                {"description": "qa-test"})])

# Subscribe STREAM, sample every 10 s (interval in nanoseconds)
sub = {"subscription": [{"path": "/interfaces/interface/state/counters",
                          "mode": "sample", "sample_interval": 10_000_000_000}],
       "mode": "stream", "encoding": "json"}
for msg in gc.subscribe2(subscribe=sub):
    print(msg)`
        }
      ],
      diagramId: "gnmi",
      diagramCaption: "A gNMI client talks to the device over a gRPC channel: Capabilities, Get, Set and Subscribe.",
      e2e: [
        "Layer: fabric verification, the last hop of the chain.",
        "After the DB shows the change, Get reads device state.",
        "Compare device state with ACO intent and DB rows.",
        "Subscribe streams counters during load tests."
      ],
      checklist: [
        "Capabilities lists the expected models and encodings",
        "Get result matches intent for every changed path",
        "Every Set verified by a follow-up Get",
        "TLS used outside the lab",
        "Stream sample interval fits the test need"
      ],
      sources: [
        { title: "gNMI specification (OpenConfig)", url: "https://github.com/openconfig/reference/blob/master/rpc/gnmi/gnmi-specification.md" },
        { title: "OpenConfig", url: "https://www.openconfig.net/" },
        { title: "pygnmi on GitHub", url: "https://github.com/akarneliuk/pygnmi" },
        { title: "gnmic documentation", url: "https://gnmic.openconfig.net/" }
      ]
    },

    /* ------------------------------------------------------------ 7 */
    {
      id: "linux",
      title: "Linux for QA",
      accent: "#84cc16",
      category: "Tooling",
      purpose: "Find facts on hosts fast: processes, services, logs, sockets and packets.",
      overview: [
        "The shell runs commands; pipes chain small tools together.",
        "systemd manages services; journalctl reads their logs.",
        "Most text logs live under /var/log.",
        "ip shows addresses and routes; ss shows sockets.",
        "tcpdump captures packets; Wireshark analyzes them visually.",
        "grep, awk, sed and Python turn logs into evidence."
      ],
      definitions: [
        { term: "Shell", def: "Command interpreter (bash) that runs programs and pipes their output." },
        { term: "Process / PID", def: "A running program and its numeric process ID." },
        { term: "systemd", def: "Init system that starts, stops and supervises services (units)." },
        { term: "journalctl", def: "Reads the systemd journal; filter by unit, time or priority." },
        { term: "/var/log", def: "Directory for system and application log files." },
        { term: "ip", def: "Shows and sets interfaces, addresses, routes and neighbors." },
        { term: "ss", def: "Socket statistics: listening ports, connections and owning processes." },
        { term: "tcpdump", def: "Command-line packet capture with filters; saves .pcap files." },
        { term: "Wireshark", def: "GUI packet analyzer that decodes protocols in .pcap files." },
        { term: "grep / awk / sed", def: "Search lines / extract columns / edit or slice text streams." }
      ],
      commands: [
        {
          title: "Processes and services",
          code: `ps aux | grep <process>
top                                   # live CPU/memory (q to quit)
systemctl status <service>
sudo systemctl restart <service>
journalctl -u <service> --since "10 min ago" -f`
        },
        {
          title: "Network",
          code: `ip -br addr                           # brief address list
ip route
ip -s link show <if-name>             # interface counters
ss -tlnp                              # listening TCP sockets + process
ping -c 3 <host>
sudo tcpdump -i <if-name> -nn -c 100 udp port 4789 -w /tmp/<capture>.pcap`
        },
        {
          title: "Logs",
          code: `grep -i "error" /var/log/<app>.log | tail -n 20
grep -c "ERROR" /var/log/<app>.log    # count matching lines
awk '{print $5}' /var/log/<app>.log | sort | uniq -c | sort -rn | head
sed -n '/<start-time>/,/<end-time>/p' /var/log/<app>.log`
        },
        {
          title: "Python log summary",
          code: `import re
from collections import Counter

pat = re.compile(r"(ERROR|WARN)\\s+(\\S+)")
with open("/var/log/<app>.log") as f:
    hits = Counter(m.group(2) for line in f if (m := pat.search(line)))
print(hits.most_common(5))`
        }
      ],
      diagramId: "linux-stack",
      diagramCaption: "From application down to the NIC, with the tools that inspect each layer.",
      e2e: [
        "Layer: host and evidence tools, used at every layer.",
        "Read ACO service logs when an API call fails.",
        "Check host interfaces and routes on GPU servers.",
        "Capture packets to prove traffic reached the fabric."
      ],
      checklist: [
        "Service status and recent logs captured for failures",
        "Interface counters checked before and after the test",
        "Packet capture filtered and saved as evidence",
        "Log time window matches the test timestamps"
      ],
      sources: [
        { title: "journalctl manual", url: "https://www.freedesktop.org/software/systemd/man/latest/journalctl.html" },
        { title: "ip(8) manual", url: "https://man7.org/linux/man-pages/man8/ip.8.html" },
        { title: "ss(8) manual", url: "https://man7.org/linux/man-pages/man8/ss.8.html" },
        { title: "tcpdump manual", url: "https://www.tcpdump.org/manpages/tcpdump.1.html" },
        { title: "Wireshark user's guide", url: "https://www.wireshark.org/docs/wsug_html_chunked/" }
      ]
    },

    /* ------------------------------------------------------------ 8 */
    {
      id: "bgp",
      title: "BGP",
      accent: "#f43f5e",
      category: "Networking",
      purpose: "The routing protocol that builds the fabric underlay and carries EVPN.",
      overview: [
        "BGP = Border Gateway Protocol; peers talk over TCP 179.",
        "An AS (Autonomous System) is one routing domain.",
        "eBGP peers are in different ASes; iBGP peers share one.",
        "Session must reach Established before routes are exchanged.",
        "Best path chosen by attributes like local-pref and AS-path.",
        "Convergence: time until all routers agree after a change."
      ],
      definitions: [
        { term: "ASN", def: "Autonomous System Number; data centers often use private ASNs per tier or device." },
        { term: "eBGP", def: "External BGP: session between different ASes; common in Clos underlays." },
        { term: "iBGP", def: "Internal BGP: session inside one AS; needs full mesh or route reflectors." },
        { term: "Neighbor / peer", def: "Configured BGP partner router, identified by IP and ASN." },
        { term: "Established", def: "Final FSM (finite state machine) state; UPDATE messages can flow." },
        { term: "Advertisement", def: "UPDATE message that announces reachable prefixes." },
        { term: "Withdrawal", def: "UPDATE message that removes prefixes that are no longer reachable." },
        { term: "AS-path", def: "List of ASes a route crossed; shorter wins; also loop prevention." },
        { term: "Local preference", def: "iBGP attribute; higher value wins inside the AS." },
        { term: "Convergence", def: "Time for all routers to settle on new best paths after a change." }
      ],
      commands: [
        {
          title: "Show commands (FRR-style; vendor syntax varies)",
          code: `show bgp summary                      # peers, state, prefixes received
show bgp neighbors <peer-ip>          # timers, state, last error
show bgp ipv4 unicast                 # BGP table
show bgp ipv4 unicast <prefix>        # all paths + chosen best path
show ip route bgp                     # routes installed from BGP`
        },
        {
          title: "What to verify",
          code: `State/PfxRcd shows a number   -> session is Established
Up/Down time keeps growing    -> no flaps
Prefixes received             = expected count per peer
Best path                     = expected next hop / AS-path
After link down               -> routes withdrawn, ECMP shrinks, no blackhole`
        },
        {
          title: "Convergence test outline",
          code: `1. Run steady traffic (or fast ping) across the fabric
2. Shut one uplink: <leaf-1> interface <uplink> down
3. Loss window in traffic = convergence time
4. Restore the link; session returns to Established`
        },
        {
          title: "gNMI path for session state",
          code: `/network-instances/network-instance[name=default]/protocols/protocol[identifier=BGP][name=BGP]/bgp/neighbors/neighbor[neighbor-address=<peer-ip>]/state/session-state`
        }
      ],
      diagramId: "bgp-fsm",
      diagramCaption: "BGP neighbor state machine. Only Established exchanges routes; errors return to Idle.",
      e2e: [
        "Layer: fabric underlay and EVPN control plane.",
        "ACO renders BGP config from intent for each device.",
        "Verify sessions and prefix counts via gNMI or CLI.",
        "Failure tests measure convergence and route withdrawal."
      ],
      checklist: [
        "All expected peers Established, none flapping",
        "Prefixes received match the design per peer",
        "Best paths and ECMP next hops as expected",
        "Link failure: routes withdrawn, convergence measured",
        "Session recovers after the link is restored"
      ],
      sources: [
        { title: "RFC 4271: BGP-4", url: "https://www.rfc-editor.org/rfc/rfc4271" },
        { title: "RFC 7938: BGP in large-scale data centers", url: "https://www.rfc-editor.org/rfc/rfc7938" },
        { title: "FRRouting: BGP", url: "https://docs.frrouting.org/en/latest/bgp.html" }
      ]
    },

    /* ------------------------------------------------------------ 9 */
    {
      id: "evpn",
      title: "EVPN",
      accent: "#f472b6",
      category: "Networking",
      purpose: "BGP control plane that distributes MAC and IP reachability for overlays.",
      overview: [
        "EVPN = Ethernet VPN, carried in BGP's L2VPN EVPN family.",
        "Replaces flood-and-learn with control-plane MAC learning.",
        "Type 2 routes carry host MAC and IP addresses.",
        "Type 3 routes build the flood list for BUM traffic.",
        "Type 5 routes carry IP prefixes inside a VRF.",
        "Route targets decide which tenant imports each route."
      ],
      definitions: [
        { term: "EVPN", def: "Ethernet VPN: BGP-based control plane for Layer 2 and Layer 3 overlays." },
        { term: "Type 2 (MAC/IP)", def: "Advertises a host MAC, optionally with its IP, behind a VTEP." },
        { term: "Type 3 (IMET)", def: "Inclusive Multicast Ethernet Tag: VTEP joins a VNI's flood list." },
        { term: "Type 5 (IP prefix)", def: "Advertises an IP prefix in a VRF; used for routed traffic." },
        { term: "BUM", def: "Broadcast, Unknown unicast and Multicast traffic that must be flooded." },
        { term: "VRF", def: "Virtual Routing and Forwarding: a separate routing table per tenant." },
        { term: "Tenant", def: "Isolated customer or workload group with its own networks." },
        { term: "RD", def: "Route Distinguisher: makes identical prefixes from different VRFs unique." },
        { term: "RT", def: "Route Target: community that controls route import and export." },
        { term: "MAC learning", def: "Leaf learns local MACs and advertises them as Type 2 routes." }
      ],
      commands: [
        {
          title: "Show commands (FRR-style)",
          code: `show bgp l2vpn evpn summary
show bgp l2vpn evpn route type macip        # Type 2
show bgp l2vpn evpn route type multicast    # Type 3
show bgp l2vpn evpn route type prefix       # Type 5
show evpn mac vni <vni>
show vrf`
        },
        {
          title: "What to verify",
          code: `Host MAC learned on local leaf   -> Type 2 advertised
Remote leaves list the MAC       -> next hop = local VTEP IP
Each VNI                         -> Type 3 from every VTEP in it
Tenant prefixes                  -> Type 5 only in the right VRF
RT import/export                 -> tenant A never sees tenant B`
        },
        {
          title: "Tenant VRF concept (generic config)",
          code: `vrf <tenant-a>
  rd <router-id>:<n>
  route-target import <asn>:<n>
  route-target export <asn>:<n>
  vni <l3-vni>`
        }
      ],
      diagramId: "evpn",
      diagramCaption: "Leaves (VTEPs) advertise Type 2 and Type 5 routes; spines reflect them to every other VTEP.",
      coverage: {
        caption: "Complete EVPN route-type coverage matrix",
        headers: ["Scenario", "T1 · AD", "T2 · MAC/IP", "T3 · IMET", "T4 · ES", "T5 · Prefix"],
        rows: [
          ["Single-homed host", "", "✅", "", "", ""],
          ["Single-leaf LACP", "", "✅", "", "", ""],
          ["EVPN MH active-active", "✅", "✅", "", "✅", ""],
          ["EVPN MH active-standby", "✅", "✅", "", "✅", ""],
          ["L2 stretch VLAN", "", "✅", "✅", "", ""],
          ["BUM replication", "", "", "✅", "", ""],
          ["Anycast gateway", "", "✅", "", "", ""],
          ["L3VNI / inter-VRF", "", "", "", "", "✅"]
        ]
      },
      labTopologies: {
        caption: "Lab or troubleshooting guide: topologies to test",
        items: [
          "Single-Homed Host",
          "EVPN MH Active-Active",
          "L2 VLAN Stretch",
          "BUM Replication",
          "Anycast Gateway",
          "L3VNI / Type-5 Routing"
        ]
      },
      e2e: [
        "Layer: fabric overlay control plane.",
        "ACO creates tenants, VRFs and VNIs from the blueprint.",
        "DB holds the tenant-to-VNI mapping; fabric shows EVPN routes.",
        "Verify MACs and prefixes appear only where intended."
      ],
      checklist: [
        "Type 2 routes present for test host MACs",
        "Type 3 routes from every VTEP per VNI",
        "Type 5 prefixes only in the correct VRF",
        "No cross-tenant leaks (RT import/export)",
        "MAC move updates remote leaves quickly"
      ],
      sources: [
        { title: "RFC 7432: BGP MPLS-based EVPN", url: "https://www.rfc-editor.org/rfc/rfc7432" },
        { title: "RFC 8365: EVPN as a network virtualization overlay", url: "https://www.rfc-editor.org/rfc/rfc8365" },
        { title: "RFC 9136: IP prefix advertisement in EVPN", url: "https://www.rfc-editor.org/rfc/rfc9136" },
        { title: "FRRouting: EVPN", url: "https://docs.frrouting.org/en/latest/evpn.html" }
      ]
    },

    /* ------------------------------------------------------------ 10 */
    {
      id: "vxlan",
      title: "VXLAN",
      accent: "#fb7185",
      category: "Networking",
      purpose: "Data-plane encapsulation that carries tenant Layer 2 over an IP fabric.",
      overview: [
        "VXLAN = Virtual eXtensible LAN: Ethernet frames inside UDP.",
        "VNI is a 24-bit ID: about 16 million segments.",
        "VTEPs on leaves encapsulate and decapsulate traffic.",
        "Outer UDP destination port is 4789.",
        "Adds 50 bytes over IPv4; raise underlay MTU.",
        "Overlay carries tenants; underlay only routes VTEP addresses."
      ],
      definitions: [
        { term: "VXLAN", def: "Virtual eXtensible LAN: tunnels Layer 2 frames across a Layer 3 network." },
        { term: "VNI", def: "VXLAN Network Identifier: 24-bit segment ID, one per tenant network." },
        { term: "VTEP", def: "VXLAN Tunnel End Point: device that adds and removes VXLAN headers." },
        { term: "Underlay", def: "Physical IP fabric that routes between VTEP addresses." },
        { term: "Overlay", def: "Virtual tenant networks built on top of the underlay." },
        { term: "Encapsulation", def: "Wrapping the original frame in new outer headers." },
        { term: "MTU", def: "Maximum Transmission Unit: largest packet a link carries without fragmenting." },
        { term: "UDP 4789", def: "IANA-assigned destination port for VXLAN." },
        { term: "Tenant isolation", def: "Different VNIs and VRFs cannot reach each other unless allowed." }
      ],
      commands: [
        {
          title: "Linux VTEP (lab)",
          code: `ip link add vxlan<vni> type vxlan id <vni> dstport 4789 local <vtep-ip> nolearning
ip -d link show vxlan<vni>
bridge fdb show dev vxlan<vni>`
        },
        {
          title: "MTU math (IPv4 underlay)",
          code: `outer Ethernet 14 + outer IPv4 20 + UDP 8 + VXLAN 8 = 50 bytes
tenant IP MTU 1500 + 50 = 1550  -> underlay MTU >= 1550 (often 9216)

# check path MTU without fragmentation (Linux)
ping -M do -s 8972 <remote-vtep-ip>     # 8972 + 28 = 9000`
        },
        {
          title: "Verify on the fabric",
          code: `show evpn vni                           # VNI state, VTEP count
show interface vxlan <n>                # vendor-specific name
sudo tcpdump -nn -i <uplink> udp port 4789 -c 20`
        }
      ],
      diagramId: "vxlan-packet",
      diagramCaption: "VXLAN packet: 50 bytes of outer headers wrapped around the original tenant frame.",
      e2e: [
        "Layer: fabric data plane for tenant traffic.",
        "ACO maps tenants to VNIs; the DB stores the mapping.",
        "Verify VTEP peers and VNI state on every leaf.",
        "Send traffic: jumbo frames pass, tenants stay isolated."
      ],
      checklist: [
        "Underlay MTU covers the 50-byte overhead",
        "Every leaf in a VNI sees all remote VTEPs",
        "Captured packets show UDP 4789 and the correct VNI",
        "Traffic between tenants is blocked"
      ],
      sources: [
        { title: "RFC 7348: VXLAN", url: "https://www.rfc-editor.org/rfc/rfc7348" },
        { title: "Linux kernel: VXLAN", url: "https://www.kernel.org/doc/html/latest/networking/vxlan.html" },
        { title: "RFC 8365: EVPN overlay", url: "https://www.rfc-editor.org/rfc/rfc8365" }
      ]
    },

    /* ------------------------------------------------------------ 11 */
    {
      id: "clos",
      title: "Clos Topology",
      accent: "#facc15",
      category: "Networking",
      purpose: "Leaf-spine design that gives every server equal, predictable paths.",
      overview: [
        "Every leaf connects to every spine; leaves never interconnect.",
        "Any leaf-to-leaf path crosses exactly one spine.",
        "ECMP spreads flows across all spines.",
        "Oversubscription = downlink bandwidth divided by uplink bandwidth.",
        "Rail-optimized: GPU n of every server shares leaf n.",
        "Losing 1 of 8 spines removes about 12.5% uplink capacity."
      ],
      definitions: [
        { term: "Leaf", def: "Top-of-rack switch that connects servers and uplinks to all spines." },
        { term: "Spine", def: "Core switch that interconnects all leaves; no servers attached." },
        { term: "Clos", def: "Multi-stage non-blocking network design; leaf-spine is a 2-tier Clos." },
        { term: "ECMP", def: "Equal-Cost Multi-Path: hashes flows across several equal routes." },
        { term: "Oversubscription", def: "Server-facing bandwidth ÷ uplink bandwidth; 1:1 is non-blocking." },
        { term: "Rail-optimized", def: "Each GPU index (rail) cabled to its own leaf for short GPU-to-GPU paths." },
        { term: "East-west traffic", def: "Server-to-server traffic inside the fabric; dominant in AI training." },
        { term: "North-south traffic", def: "Traffic entering or leaving the fabric." },
        { term: "Failure domain", def: "The part of the fabric affected when one component fails." },
        { term: "ESI", def: "Ethernet Segment Identifier: ID that groups the links of one multihomed CE." }
      ],
      commands: [
        {
          title: "Capacity math",
          code: `links between tiers     = leaves × spines
leaf uplink capacity    = spines × link speed
oversubscription        = server-facing Gbps ÷ uplink Gbps     (1:1 = non-blocking)
capacity lost per spine = 1 ÷ spines                           (8 spines -> 12.5%)
example: 16×400G down, 16×400G up -> 1:1 (typical AI back-end)`
        },
        {
          title: "Verify cabling and ECMP",
          code: `show lldp neighbors                         # every leaf sees every spine, no leaf-leaf
show ip route <remote-leaf-loopback>        # N equal-cost next hops = N spines
show interfaces counters                    # uplinks evenly loaded under traffic`
        }
      ],
      diagramId: "clos",
      diagramCaption: "3 spines, 4 leaves, full mesh between tiers. Servers attach only to leaves. CE attachment models below.",
      attachments: {
        caption: "CE attachment models (CE = customer edge: a server or host attached to leaves)",
        headers: ["CE attachment model", "ESI required", "Active links", "Redundancy", "EVPN multihoming"],
        rows: [
          ["Single CE → single leaf", "No", "1", "No", "No"],
          ["Port-channel → single leaf", "No", "Multiple (same leaf)", "Link only", "No"],
          ["Dual-homed active/active", "Yes", "All", "Yes", "Yes"],
          ["Dual-homed active/standby", "Yes", "One", "Yes", "Yes"]
        ]
      },
      e2e: [
        "Layer: physical and logical fabric design.",
        "ACO blueprint defines leaves, spines, links and cabling.",
        "Verify LLDP cabling matches the blueprint.",
        "Under load, check ECMP spreads traffic evenly."
      ],
      checklist: [
        "LLDP neighbors match blueprint cabling",
        "No leaf-to-leaf links present",
        "Each remote route has one ECMP path per spine",
        "Spine failure: capacity drop matches 1 ÷ spines",
        "Uplink utilization balanced under load"
      ],
      sources: [
        { title: "RFC 7938: BGP in large-scale data centers", url: "https://www.rfc-editor.org/rfc/rfc7938" },
        { title: "Clos network (Wikipedia)", url: "https://en.wikipedia.org/wiki/Clos_network" },
        { title: "NVIDIA DGX SuperPOD documentation", url: "https://docs.nvidia.com/dgx-superpod/" }
      ]
    },

    /* ------------------------------------------------------------ 12 */
    {
      id: "rdma",
      title: "Lossless RDMA (RoCEv2, PFC, ECN)",
      accent: "#f97316",
      category: "AI Fabric",
      purpose: "Keep GPU-to-GPU RDMA traffic fast and loss-free on Ethernet.",
      overview: [
        "RDMA = Remote Direct Memory Access; bypasses the remote CPU.",
        "RoCEv2 = RDMA over Converged Ethernet v2, on UDP 4791.",
        "PFC pauses one priority class when a buffer fills.",
        "ECN marks packets early instead of dropping them.",
        "Receiver returns CNP; sender's DCQCN lowers its rate.",
        "Lossless avoids retransmits but risks pause storms."
      ],
      definitions: [
        { term: "RDMA", def: "Remote Direct Memory Access: NIC reads/writes remote memory without the CPU." },
        { term: "RoCEv2", def: "RDMA over Converged Ethernet v2: RDMA in routable UDP/IP (port 4791)." },
        { term: "PFC", def: "Priority Flow Control (IEEE 802.1Qbb): pause frames per priority class." },
        { term: "ECN", def: "Explicit Congestion Notification: switch marks IP header bits (CE) instead of dropping." },
        { term: "CNP", def: "Congestion Notification Packet: receiver tells the sender to slow down." },
        { term: "DCQCN", def: "Data Center Quantized Congestion Notification: RoCE rate control using ECN and CNP." },
        { term: "DSCP", def: "Differentiated Services Code Point: IP header field that maps traffic to a queue." },
        { term: "Lossless queue", def: "Queue protected by PFC so packets wait instead of dropping." },
        { term: "Headroom", def: "Buffer kept to absorb in-flight packets after a pause is sent." },
        { term: "Pause storm", def: "Pauses spread hop by hop and stall traffic; watchdogs stop it." }
      ],
      commands: [
        {
          title: "Host side (NVIDIA NIC example)",
          code: `ibv_devices                          # list RDMA devices
ibv_devinfo -d <rdma-dev>
show_gids                            # find the RoCE v2 GID index
mlnx_qos -i <if-name>                # PFC per priority, trust mode (pcp/dscp)
ethtool -S <if-name> | grep -E "pause|prio|ecn|cnp|discard"`
        },
        {
          title: "Switch side (generic syntax)",
          code: `show interfaces <if-name> priority-flow-control   # PFC TX/RX pause frames per priority
show qos interface <if-name>                      # DSCP -> traffic class -> queue
show interfaces <if-name> counters ecn            # ECN-marked packets
show interfaces <if-name> counters drops          # must stay 0 on the lossless queue`
        },
        {
          title: "What good looks like (values vary by design)",
          code: `RoCE DSCP (often 26)  -> lossless queue (often 3), same on every hop
CNP DSCP (often 48)   -> high-priority queue
Drops on lossless queue = 0
ECN marks > 0 under congestion; PFC pauses low and bounded
No PFC watchdog / deadlock events`
        }
      ],
      diagramId: "rdma",
      diagramCaption: "Congestion at a leaf: ECN marks, receiver sends CNP to slow the sender, PFC pauses as the last resort.",
      e2e: [
        "Layer: fabric QoS (quality of service) for AI traffic.",
        "ACO pushes PFC, ECN and DSCP maps as intent.",
        "Verify QoS config via gNMI on every hop.",
        "Under load, read pause, ECN and drop counters."
      ],
      checklist: [
        "DSCP-to-queue map identical on hosts and every switch [verify]",
        "Zero drops on the lossless queue under load",
        "ECN marks appear before PFC pauses dominate",
        "CNP counters rise on senders during congestion",
        "No pause storms or PFC watchdog events"
      ],
      sources: [
        { title: "IEEE 802.1Qbb: Priority-based Flow Control", url: "https://1.ieee802.org/dcb/802-1qbb/" },
        { title: "RFC 3168: Explicit Congestion Notification", url: "https://www.rfc-editor.org/rfc/rfc3168" },
        { title: "DCQCN paper (SIGCOMM 2015)", url: "https://conferences.sigcomm.org/sigcomm/2015/pdf/papers/p523.pdf" },
        { title: "RDMA over Converged Ethernet (Wikipedia)", url: "https://en.wikipedia.org/wiki/RDMA_over_Converged_Ethernet" }
      ]
    },

    /* ------------------------------------------------------------ 13 */
    {
      id: "nccl",
      title: "NCCL / RCCL & Collectives",
      accent: "#fbbf24",
      category: "AI Fabric",
      purpose: "GPU communication libraries whose collectives create the fabric's AI traffic.",
      overview: [
        "NCCL is NVIDIA's collective library; RCCL is AMD's version.",
        "Collectives move data among all GPUs in a job.",
        "All-reduce sums gradients; it dominates data-parallel training.",
        "Ring and tree algorithms trade bandwidth against latency.",
        "nccl-tests measure collective bandwidth across nodes.",
        "Compare bus bandwidth, not algorithm bandwidth, to link speed."
      ],
      definitions: [
        { term: "Collective", def: "Operation where all ranks (GPUs) take part in one data exchange." },
        { term: "All-reduce", def: "Every GPU ends with the sum (or other op) of all GPUs' data." },
        { term: "All-gather", def: "Every GPU ends with the concatenation of all GPUs' chunks." },
        { term: "Reduce-scatter", def: "Data is reduced, then each GPU keeps one distinct chunk." },
        { term: "All-to-all", def: "Each GPU sends a distinct chunk to every other GPU (e.g. MoE models)." },
        { term: "Broadcast", def: "One root GPU sends the same data to all others." },
        { term: "Ring vs. tree", def: "Ring: best bandwidth for large messages; tree: lower latency at scale." },
        { term: "algbw vs. busbw", def: "algbw = size ÷ time; busbw adjusts for the algorithm to compare with link speed." },
        { term: "NCCL_DEBUG", def: "Env var; INFO prints topology, transports and errors." },
        { term: "NCCL_IB_HCA", def: "Env var that selects which RDMA NICs (HCAs) NCCL uses." }
      ],
      commands: [
        {
          title: "Build and run nccl-tests",
          code: `git clone https://github.com/NVIDIA/nccl-tests.git && cd nccl-tests
make MPI=1 MPI_HOME=<mpi-path> CUDA_HOME=<cuda-path> NCCL_HOME=<nccl-path>

mpirun -np 16 -H <node-1>:8,<node-2>:8 -x NCCL_DEBUG=INFO -x NCCL_IB_HCA=<hca-list> ./build/all_reduce_perf -b 8 -e 8G -f 2 -g 1`
        },
        {
          title: "RCCL (AMD) uses rccl-tests with the same flags",
          code: `mpirun -np 16 -H <node-1>:8,<node-2>:8 ./build/all_reduce_perf -b 8 -e 8G -f 2 -g 1`
        },
        {
          title: "Useful environment variables",
          code: `NCCL_DEBUG=INFO              # topology and transport: NET/IB means RDMA is used
NCCL_DEBUG_SUBSYS=INIT,NET
NCCL_IB_HCA=<hca-list>       # which RDMA NICs to use
NCCL_SOCKET_IFNAME=<if-name> # bootstrap / control interface
NCCL_ALGO=Ring               # force an algorithm (testing only)
NCCL_IB_GID_INDEX=<n>        # RoCE v2 GID index`
        },
        {
          title: "Reading the output",
          code: `size  count  type  redop  time(us)  algbw(GB/s)  busbw(GB/s)
busbw(all-reduce) = algbw × 2(n-1)/n      n = number of ranks
Compare large-message busbw to the baseline and to NIC line rate`
        }
      ],
      diagramId: "nccl-ring",
      diagramCaption: "Ring all-reduce on 4 GPUs: each GPU sends to its neighbor; reduce-scatter then all-gather.",
      e2e: [
        "Layer: workload that validates the fabric end to end.",
        "Run after ACO deploy and fabric checks pass.",
        "Low busbw points to RDMA, QoS or cabling issues.",
        "Store results with the blueprint version for regression."
      ],
      checklist: [
        "NCCL_DEBUG shows NET/IB (RDMA), not socket fallback",
        "Large-message busbw within tolerance of baseline",
        "Results stable across repeated runs",
        "Fabric counters checked during the run (PFC, ECN, drops)"
      ],
      sources: [
        { title: "NCCL user guide", url: "https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/index.html" },
        { title: "NCCL environment variables", url: "https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/env.html" },
        { title: "nccl-tests on GitHub", url: "https://github.com/NVIDIA/nccl-tests" },
        { title: "nccl-tests: performance (algbw vs busbw)", url: "https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md" },
        { title: "RCCL documentation (ROCm)", url: "https://rocm.docs.amd.com/projects/rccl/en/latest/" }
      ]
    },

    /* ------------------------------------------------------------ 14 */
    {
      id: "benchmarking",
      title: "Benchmarking (RDMA, MPI, RoCE)",
      accent: "#ef4444",
      category: "Testing",
      purpose: "Measure fabric performance repeatably and compare it to a trusted baseline.",
      overview: [
        "perftest tools measure raw RDMA bandwidth and latency.",
        "MPI launches one process (rank) per GPU or core.",
        "Warm up first; discard the first results.",
        "Repeat runs; report median and variance, not one number.",
        "Compare only with a baseline from the same setup.",
        "Document conditions: versions, MTU, QoS, topology, load."
      ],
      definitions: [
        { term: "perftest", def: "Open-source suite of RDMA micro-benchmarks (ib_write_bw, ib_read_lat, …)." },
        { term: "ib_write_bw", def: "Measures RDMA WRITE bandwidth between two hosts." },
        { term: "ib_read_lat", def: "Measures RDMA READ round-trip latency between two hosts." },
        { term: "MPI", def: "Message Passing Interface: standard for multi-process parallel jobs." },
        { term: "Rank", def: "One MPI process, numbered 0 to N-1." },
        { term: "mpirun", def: "Launcher that starts ranks on the listed hosts." },
        { term: "Baseline", def: "Trusted reference result from a known-good setup." },
        { term: "Warm-up", def: "Initial runs that settle caches, clocks and connections; not measured." },
        { term: "Variance", def: "Spread of repeated results; report as stdev or coefficient of variation." },
        { term: "Regression threshold", def: "Allowed drop vs. baseline (e.g. 5%) before a test fails." }
      ],
      commands: [
        {
          title: "perftest bandwidth and latency",
          code: `# server side
ib_write_bw -d <rdma-dev> -x <gid-index> --report_gbits -s 1048576 -D 10
# client side
ib_write_bw -d <rdma-dev> -x <gid-index> --report_gbits -s 1048576 -D 10 <server-host>
# latency (run on both sides as above)
ib_read_lat -d <rdma-dev> -x <gid-index> <server-host>`
        },
        {
          title: "MPI sanity and OSU micro-benchmark",
          code: `mpirun --version
mpirun -np 4 -H <node-1>:2,<node-2>:2 hostname     # ranks placed as expected?
mpirun -np 2 -H <node-1>,<node-2> ./osu_bw          # point-to-point bandwidth`
        },
        {
          title: "Compare to baseline (Python)",
          code: `import statistics as st

runs = [<run-1>, <run-2>, <run-3>, <run-4>, <run-5>]   # Gb/s, after warm-up
median = st.median(runs)
cv = st.stdev(runs) / st.mean(runs)                    # coefficient of variation
baseline = <baseline-gbps>

assert cv < 0.03, "too noisy: investigate before comparing"
assert median >= baseline * 0.95, f"regression: {median:.1f} vs {baseline}"`
        }
      ],
      diagramId: "bench-pipeline",
      diagramCaption: "Benchmark pipeline: setup → run → collect → compare to baseline → report, with a feedback loop.",
      e2e: [
        "Layer: performance verification after functional checks pass.",
        "Runs on the fabric that ACO deployed and validated.",
        "Results tagged with blueprint and software versions.",
        "A regression vs. baseline blocks upgrade sign-off."
      ],
      checklist: [
        "Warm-up run done and excluded",
        "At least 5 repeated runs; variance recorded",
        "Same message sizes and flags as the baseline",
        "Test conditions documented in the report",
        "Result within the agreed threshold of baseline [verify]"
      ],
      sources: [
        { title: "perftest on GitHub", url: "https://github.com/linux-rdma/perftest" },
        { title: "Open MPI: mpirun", url: "https://docs.open-mpi.org/en/main/man-openmpi/man1/mpirun.1.html" },
        { title: "OSU Micro-Benchmarks", url: "https://mvapich.cse.ohio-state.edu/benchmarks/" }
      ]
    },

    /* ------------------------------------------------------------ 15 */
    {
      id: "telemetry",
      title: "Telemetry & Observability",
      accent: "#14b8a6",
      category: "Platform",
      purpose: "Collect, store and visualize fabric metrics, then prove they are accurate.",
      overview: [
        "Devices stream OpenConfig counters via gNMI; logs go to syslog.",
        "Prometheus scrapes metrics and stores time series.",
        "PromQL queries rates, sums and percentiles.",
        "Grafana dashboards visualize metrics for people.",
        "Mimir keeps metrics long term at scale.",
        "Device state is the source of truth for accuracy."
      ],
      definitions: [
        { term: "Telemetry", def: "Automatic collection of metrics and state from devices and hosts." },
        { term: "Counter vs. gauge", def: "Counter only goes up (bytes); gauge goes up and down (temperature)." },
        { term: "Scrape", def: "Prometheus pulling metrics from an HTTP /metrics endpoint." },
        { term: "Time series", def: "Values of one metric plus labels, over time." },
        { term: "PromQL", def: "Prometheus Query Language for selecting and aggregating series." },
        { term: "rate()", def: "Per-second average increase of a counter over a time window." },
        { term: "Grafana", def: "Dashboard and alerting UI on top of Prometheus and other sources." },
        { term: "Mimir", def: "Grafana's scalable long-term storage for Prometheus metrics." },
        { term: "Syslog", def: "Standard protocol for sending device log messages to a collector." },
        { term: "Sampling interval", def: "Time between data points; limits how fast changes are seen." }
      ],
      commands: [
        {
          title: "PromQL (metric names depend on the exporter)",
          code: `up{job="<exporter-job>"}                                   # 1 = target scraped
rate(<if_in_octets_metric>{device="<leaf-1>"}[5m]) * 8      # bits per second
sum by (device) (increase(<pfc_pause_metric>[10m]))         # pause frames
histogram_quantile(0.99, rate(<latency_bucket_metric>[5m])) # p99 latency`
        },
        {
          title: "Prometheus HTTP API",
          code: `curl -s "http://<prometheus-host>:9090/api/v1/query?query=up" | python -m json.tool`
        },
        {
          title: "Accuracy check against the device",
          code: `1. gNMI Get counter on the device at t0           -> value A
2. Same counter in Prometheus at t0              -> value P
3. |A - P| within one sampling interval of traffic
4. Repeat at t1; compare deltas (rates), not raw totals`
        },
        {
          title: "GPU and NIC metrics",
          code: `nvidia-smi --query-gpu=utilization.gpu,memory.used,temperature.gpu --format=csv
ethtool -S <if-name> | grep -E "rx_bytes|tx_bytes|discard"
# DCGM exporter exposes GPU metrics to Prometheus`
        }
      ],
      diagramId: "telemetry",
      diagramCaption: "Device counters → collector → Prometheus → Grafana, with an accuracy loop back to device state.",
      e2e: [
        "Layer: observability across every other layer.",
        "Confirms ACO changes and anomalies show in dashboards.",
        "Compare telemetry values with gNMI Get from the device.",
        "Check alerts fire for injected failures."
      ],
      checklist: [
        "All devices and exporters report up == 1",
        "Telemetry matches device counters within one interval",
        "No gaps in time series during the test",
        "Dashboards show the injected failure",
        "Retention covers the regression comparison window"
      ],
      sources: [
        { title: "Prometheus overview", url: "https://prometheus.io/docs/introduction/overview/" },
        { title: "PromQL basics", url: "https://prometheus.io/docs/prometheus/latest/querying/basics/" },
        { title: "Grafana documentation", url: "https://grafana.com/docs/grafana/latest/" },
        { title: "Grafana Mimir documentation", url: "https://grafana.com/docs/mimir/latest/" },
        { title: "NVIDIA DCGM exporter", url: "https://github.com/NVIDIA/dcgm-exporter" }
      ]
    },

    /* ------------------------------------------------------------ 16 */
    {
      id: "apstra",
      title: "ACO",
      accent: "#2dd4bf",
      category: "Platform",
      purpose: "Intent-based fabric management: design, deploy, validate and operate from one intent.",
      overview: [
        "Intent-based: state the outcome; the system builds configs.",
        "A blueprint is the intent for one fabric.",
        "Loop: design → deploy → validate, continuously.",
        "Day 0 design, Day 1 deploy, Day 2 operate.",
        "Commit applies changes; rollback restores an earlier revision.",
        "A graph database is the single source of truth."
      ],
      definitions: [
        { term: "IBN", def: "Intent-Based Networking: describe the desired outcome, not device commands." },
        { term: "Blueprint", def: "Intent plus design for one fabric instance, with revisions." },
        { term: "Design / Deploy / Validate", def: "Model the fabric, push configs, then check reality matches." },
        { term: "Day 0 / 1 / 2", def: "Design and planning / bring-up and deploy / ongoing operations." },
        { term: "Commit", def: "Applies staged blueprint changes and creates a new revision." },
        { term: "Time Voyager", def: "Apstra feature that rolls a blueprint back to an earlier revision." },
        { term: "Multi-vendor", def: "One intent rendered into each vendor's device configuration." },
        { term: "Graph database", def: "Stores devices, links and intent as nodes and edges: the source of truth." },
        { term: "Anomaly", def: "Detected difference between intent and actual device state." },
        { term: "Continuous validation", def: "Telemetry checked against intent all the time, not once." }
      ],
      commands: [
        {
          title: "Apstra-style REST API (ACO endpoints may differ) [verify]",
          code: `# get an auth token
curl -s -X POST https://<apstra-host>/api/aaa/login -H "Content-Type: application/json" -d '{"username":"<user>","password":"<password>"}'
# list blueprints
curl -s -H "AuthToken: <token>" https://<apstra-host>/api/blueprints
# anomalies for one blueprint
curl -s -H "AuthToken: <token>" https://<apstra-host>/api/blueprints/<blueprint-id>/anomalies`
        },
        {
          title: "Commit and rollback test outline",
          code: `1. Stage a change in the blueprint (e.g. add a virtual network)
2. Review the diff, then commit            -> revision N+1
3. Wait for deploy; anomaly count           -> 0
4. gNMI: devices match the new intent
5. Roll back to revision N; verify the network is removed`
        }
      ],
      diagramId: "apstra-loop",
      diagramCaption: "Intent → blueprint → device configs → continuous validation, looping back on anomalies.",
      e2e: [
        "Layer: orchestration, the brain of the chain.",
        "UI/API actions change intent in the blueprint.",
        "Commit renders device configs and pushes them.",
        "Continuous validation flags anomalies when reality drifts."
      ],
      checklist: [
        "Staged diff matches the requested change",
        "Commit creates a new revision with a timestamp",
        "Zero anomalies after deploy settles",
        "Rollback restores the previous state on devices",
        "Injected drift raises an anomaly"
      ],
      sources: [
        { title: "Juniper Apstra documentation", url: "https://www.juniper.net/documentation/product/us/en/juniper-apstra/" },
        { title: "DriveNets (public site)", url: "https://drivenets.com/" }
      ]
    },

    /* ------------------------------------------------------------ 17 */
    {
      id: "kubernetes",
      title: "Kubernetes, Helm & Argo CD",
      accent: "#60a5fa",
      category: "Platform",
      purpose: "Deploy, upgrade and troubleshoot the containerized services of the platform.",
      overview: [
        "Control plane decides; worker nodes run the pods.",
        "A pod is one or more containers sharing network.",
        "Deployments keep N replicas running and handle rollouts.",
        "Services give pods a stable name and address.",
        "Helm packages manifests as charts configured by values files.",
        "Argo CD syncs the cluster to Git and flags drift."
      ],
      definitions: [
        { term: "API server", def: "Front door of the control plane; every kubectl call goes here." },
        { term: "etcd", def: "Key-value store that holds all cluster state." },
        { term: "Scheduler / controllers", def: "Scheduler places pods on nodes; controllers drive actual toward desired state." },
        { term: "kubelet / kube-proxy", def: "Node agent that runs pods / node component that programs Service networking." },
        { term: "Container runtime", def: "Software that runs containers on a node (e.g. containerd)." },
        { term: "Pod", def: "Smallest deployable unit: one or more containers with shared IP." },
        { term: "Deployment", def: "Manages replica pods and rolling updates or rollbacks." },
        { term: "Service", def: "Stable virtual IP and DNS name in front of matching pods." },
        { term: "Helm chart / values", def: "Templated manifest package / per-environment settings for it." },
        { term: "Argo CD", def: "GitOps tool: keeps the cluster in sync with Git and shows drift." }
      ],
      commands: [
        {
          title: "kubectl troubleshooting",
          code: `kubectl get pods -n <namespace> -o wide
kubectl describe pod <pod> -n <namespace>          # events: why it fails
kubectl logs <pod> -n <namespace> -c <container> --since=15m
kubectl logs <pod> -n <namespace> --previous       # last crashed container
kubectl apply -f <manifest>.yaml
kubectl rollout status deployment/<name> -n <namespace>
kubectl rollout undo deployment/<name> -n <namespace>
kubectl get events -n <namespace> --sort-by=.lastTimestamp`
        },
        {
          title: "Helm",
          code: `helm list -n <namespace>
helm get values <release> -n <namespace>
helm upgrade --install <release> <chart> -f values-<env>.yaml -n <namespace>
helm history <release> -n <namespace>
helm rollback <release> <revision> -n <namespace>`
        },
        {
          title: "Argo CD",
          code: `argocd app list
argocd app get <app>          # Sync: Synced/OutOfSync, Health: Healthy/Degraded
argocd app diff <app>         # live cluster vs. Git
argocd app sync <app>`
        },
        {
          title: "Pod status cheat sheet",
          code: `Pending            -> not scheduled (resources, node selector)
ContainerCreating  -> image pull or volume mount in progress
CrashLoopBackOff   -> app keeps exiting; read logs --previous
ImagePullBackOff   -> wrong image tag or registry auth
Running, not Ready -> readiness probe failing`
        }
      ],
      diagramId: "k8s",
      diagramCaption: "Control plane and worker nodes. Helm and Argo CD both deliver manifests through the API server.",
      e2e: [
        "Layer: platform hosting ACO services and its database. [verify]",
        "Upgrade tests: Helm/Argo CD rollout, then rerun E2E suite.",
        "Failed API calls: check pod status and logs first.",
        "Argo CD drift means the cluster no longer matches Git."
      ],
      checklist: [
        "All pods Running and Ready after deploy",
        "Restart counts not climbing during the test run",
        "Image tags match the release under test",
        "Argo CD app is Synced and Healthy",
        "Rollback tested; E2E suite passes after it"
      ],
      sources: [
        { title: "Kubernetes components", url: "https://kubernetes.io/docs/concepts/overview/components/" },
        { title: "kubectl quick reference", url: "https://kubernetes.io/docs/reference/kubectl/quick-reference/" },
        { title: "Debug pods", url: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/" },
        { title: "Helm documentation", url: "https://helm.sh/docs/" },
        { title: "Argo CD documentation", url: "https://argo-cd.readthedocs.io/en/stable/" }
      ]
    },

    /* ------------------------------------------------------------ 18 */
    {
      id: "vscode",
      title: "VS Code & Claude Code",
      accent: "#6366f1",
      category: "Tooling",
      purpose: "Daily workspace: write, run and debug tests with AI help.",
      overview: [
        "The Python extension adds interpreters, linting and debugging.",
        "Test Explorer discovers and runs pytest tests.",
        "The integrated terminal runs commands beside your code.",
        "The Claude Code extension requires VS Code 1.98.0 or later.",
        "Ask for a plan first, review it, then allow edits.",
        "@-mention files to give Claude precise context."
      ],
      definitions: [
        { term: "Command Palette", def: "Ctrl+Shift+P: search box for every VS Code command." },
        { term: "Python extension", def: "Microsoft extension for interpreter selection, IntelliSense, testing and debugging." },
        { term: "Virtual env (venv)", def: "Isolated Python environment with its own packages per project." },
        { term: "Test Explorer", def: "Testing side bar that lists, runs and debugs discovered tests." },
        { term: "Integrated terminal", def: "Shell panel inside VS Code, opened in the workspace folder." },
        { term: "Breakpoint", def: "Line where the debugger pauses so you can inspect variables." },
        { term: "Claude Code", def: "Anthropic's agentic coding assistant, in the terminal and as a VS Code extension." },
        { term: "Plan mode", def: "Claude proposes a plan without editing files until you approve." },
        { term: "@-mention", def: "Reference a file or folder (e.g. @tests/test_api.py) in a prompt." },
        { term: "CLAUDE.md", def: "Markdown file of project rules and context Claude reads automatically." }
      ],
      commands: [
        {
          title: "Shortcuts (Windows/Linux; macOS uses Cmd)",
          code: `Ctrl+Shift+P   Command Palette
Ctrl+\`         toggle integrated terminal
Ctrl+P         quick open a file
F5             start debugging
Ctrl+Shift+X   Extensions view`
        },
        {
          title: "Python + pytest setup",
          code: `python -m venv .venv
.venv\\Scripts\\activate            # Windows
source .venv/bin/activate          # Linux / macOS
pip install pytest requests "psycopg[binary]" pygnmi
# Command Palette > "Python: Configure Tests" > pytest`
        },
        {
          title: ".vscode/settings.json",
          code: `{
  "python.testing.pytestEnabled": true,
  "python.testing.pytestArgs": ["tests", "-v"]
}`
        },
        {
          title: "Claude Code",
          code: `claude                          # start in the integrated terminal
/init                           # create CLAUDE.md with project notes
Shift+Tab                       # cycle permission modes, including plan mode
@tests/test_bgp.py explain the fixtures used here
Plan first: add a 401 negative test for <resource>. Do not edit yet.`
        }
      ],
      diagramId: "vscode-layout",
      diagramCaption: "Layout sketch: explorer and tests on the left, editor and terminal in the middle, Claude Code on the right.",
      e2e: [
        "Layer: tooling used to build and run every test.",
        "Write pytest suites for API, DB and gNMI checks.",
        "Run and debug single tests from Test Explorer.",
        "Claude Code drafts tests and summaries; you review them."
      ],
      checklist: [
        "Correct venv interpreter selected",
        "Test Explorer discovers all tests",
        "Breakpoint debugging works on a failing test",
        "Claude Code plans reviewed before edits are accepted",
        "No secrets in prompts or committed files"
      ],
      sources: [
        { title: "VS Code: Python tutorial", url: "https://code.visualstudio.com/docs/python/python-tutorial" },
        { title: "VS Code: Python testing", url: "https://code.visualstudio.com/docs/python/testing" },
        { title: "Claude Code overview", url: "https://docs.anthropic.com/en/docs/claude-code/overview" },
        { title: "Claude Code in VS Code", url: "https://docs.anthropic.com/en/docs/claude-code/ide-integrations" }
      ]
    },

    /* ------------------------------------------------------------ 19 */
    {
      id: "ai-agents",
      title: "AI Agents & MCP",
      accent: "#c084fc",
      category: "Tooling",
      purpose: "Use AI agents with tools to speed up test design, runs and reporting.",
      overview: [
        "An agent is an LLM that plans, calls tools, and iterates.",
        "Skills package reusable instructions and scripts for a task.",
        "Rules files in markdown set project conventions.",
        "MCP = Model Context Protocol, a standard way to expose tools.",
        "MCP servers wrap tests, databases and fabric APIs.",
        "A human reviews plans, risky actions and final evidence."
      ],
      definitions: [
        { term: "LLM", def: "Large Language Model: the AI model that reads and writes text and code." },
        { term: "Agent", def: "LLM in a loop that plans, calls tools, observes results and continues." },
        { term: "Agent skill", def: "Folder of instructions and scripts the agent loads for a specific task." },
        { term: "Rules file", def: "Markdown instructions (e.g. CLAUDE.md) applied to every session in a project." },
        { term: "MCP", def: "Model Context Protocol: open standard connecting AI apps to tools and data." },
        { term: "MCP server", def: "Program that exposes tools, resources or prompts over MCP." },
        { term: "MCP client / host", def: "The AI app side that connects to servers and calls their tools." },
        { term: "Tool", def: "Named function with a schema that the agent can call (e.g. run_query)." },
        { term: "Prompt-driven workflow", def: "Repeatable sequence of prompts that turns input into a deliverable." },
        { term: "Human-in-the-loop", def: "A person approves key steps before the agent continues." }
      ],
      commands: [
        {
          title: "Example rules file (CLAUDE.md)",
          code: `# QA rules
- Use pytest; one behavior per test; Arrange-Act-Assert.
- DB checks are read-only SELECTs.
- Never run gNMI Set on shared fabrics.
- Placeholders only: <leaf-1>, <token>. No real hosts or secrets.
- Every report lists versions, blueprint revision and timestamps.`
        },
        {
          title: "MCP server config (generic JSON)",
          code: `{
  "mcpServers": {
    "postgres-readonly": {
      "command": "<mcp-server-command>",
      "args": ["<readonly-connection-string>"]
    },
    "test-runner": { "command": "<path-to-server>", "args": [] }
  }
}`
        },
        {
          title: "Claude Code MCP commands",
          code: `claude mcp add <name> -- <command> <args>
claude mcp list
/mcp                                # inside a session: server status`
        },
        {
          title: "Prompt workflow",
          code: `1. "Read <requirement>.md; list E2E scenarios with their layers."
2. Review the list -> "Write pytest for scenario 3 only."
3. "Run it; collect API, DB and gNMI evidence."
4. "Draft the QA report." -> a human verifies and signs off`
        }
      ],
      diagramId: "mcp",
      diagramCaption: "Agent ↔ MCP client ↔ MCP servers for tests, database and fabric tools, with a human review gate.",
      e2e: [
        "Layer: assistant across all layers, never the final judge.",
        "Agent turns requirements into scenarios and pytest code.",
        "MCP tools query the DB, run tests, read fabric state.",
        "Human approves Set operations and the final sign-off."
      ],
      checklist: [
        "MCP database access is read-only",
        "Agent cannot change a shared fabric without approval",
        "Generated tests reviewed and run before merge",
        "Report evidence traced to real tool output"
      ],
      sources: [
        { title: "Model Context Protocol", url: "https://modelcontextprotocol.io/" },
        { title: "Claude Code: MCP", url: "https://docs.anthropic.com/en/docs/claude-code/mcp" },
        { title: "Agent Skills overview", url: "https://docs.anthropic.com/en/docs/agents-and-tools/agent-skills/overview" },
        { title: "Building effective agents (Anthropic)", url: "https://www.anthropic.com/engineering/building-effective-agents" }
      ]
    },

    /* ------------------------------------------------------------ 20 */
    {
      id: "use-cases",
      type: "usecases",
      title: "Use Cases (E2E flows)",
      accent: "#e5e7eb",
      category: "E2E",
      purpose: "End-to-end flows across ACO, PostgreSQL and the fabric, layer by layer.",
      flow: [
        { label: "USER ACTION", topic: "REST API", tab: "rest-api" },
        { label: "ACO API", topic: "Apstra ACO", tab: "apstra" },
        { label: "POSTGRESQL", topic: "PostgreSQL", tab: "postgresql" },
        { label: "gNMI / FABRIC", topic: "gNMI · BGP · EVPN", tab: "gnmi" },
        { label: "VERIFIED RESULT", topic: "pytest report", tab: "pytest" }
      ],
      groups: [
        { id: "aco", title: "ACO flows", color: "#38bdf8" },
        { id: "db", title: "Database flows", color: "#34d399" },
        { id: "fabric", title: "Fabric flows", color: "#f59e0b" }
      ],
      useCases: [
        {
          group: "aco",
          name: "Create a blueprint and commit it",
          preconditions: "ACO reachable; valid API token; design template and devices available. [verify]",
          steps: [
            { action: "POST a new blueprint from a template", layer: "ACO API", expected: "201 Created; body contains the blueprint ID", tool: "pytest + requests" },
            { action: "Validate the response body", layer: "ACO API", expected: "Body matches the OpenAPI schema", tool: "jsonschema" },
            { action: "Commit the staged blueprint", layer: "ACO", expected: "New revision created; deploy starts", tool: "pytest + requests" },
            { action: "Query the blueprint row", layer: "PostgreSQL", expected: "Row exists; state committed; created_at after action time [verify]", tool: "psycopg query" },
            { action: "Read BGP neighbor state on the leaves", layer: "Fabric", expected: "All sessions Established", tool: "pygnmi Get" }
          ],
          checklist: [
            "Blueprint ID consistent across API, DB and logs",
            "Revision number incremented by one",
            "Zero anomalies after deploy"
          ]
        },
        {
          group: "aco",
          name: "Add a device and verify it reaches the desired state",
          preconditions: "Committed blueprint; new device cabled and reachable on management.",
          steps: [
            { action: "Assign the device to a leaf slot", layer: "ACO API", expected: "2xx; device appears in the staged blueprint", tool: "pytest + requests" },
            { action: "Commit and poll the device state", layer: "ACO", expected: "Device state becomes deployed within the timeout", tool: "pytest + requests (polling)" },
            { action: "Query the device row", layer: "PostgreSQL", expected: "Row with serial, role leaf, status active [verify]", tool: "psycopg query" },
            { action: "Read device config and state", layer: "Fabric", expected: "Hostname, loopback and BGP config match intent", tool: "pygnmi Get" },
            { action: "Check LLDP and BGP", layer: "Fabric", expected: "LLDP to every spine; sessions Established", tool: "pygnmi Get / CLI" }
          ],
          checklist: [
            "Device reaches desired state within the timeout",
            "No anomalies for the new device",
            "Existing traffic unaffected"
          ]
        },
        {
          group: "aco",
          name: "Roll back a change and verify the rollback",
          preconditions: "Blueprint with at least two revisions; baseline device state captured.",
          steps: [
            { action: "Record current revision and device state", layer: "ACO + Fabric", expected: "Baseline saved as test evidence", tool: "pytest fixture + pygnmi Get" },
            { action: "Roll back to the previous revision", layer: "ACO API", expected: "2xx; rollback job created", tool: "pytest + requests" },
            { action: "Query the revision history", layer: "PostgreSQL", expected: "New revision row pointing to the restored content [verify]", tool: "psycopg query" },
            { action: "Read the changed paths on devices", layer: "Fabric", expected: "Config equals the pre-change baseline", tool: "pygnmi Get" }
          ],
          checklist: [
            "Rollback removes only the reverted change",
            "Devices match the older intent",
            "Anomalies cleared after rollback"
          ]
        },
        {
          group: "db",
          name: "Verify DB rows after an ACO action",
          preconditions: "Read-only DB user; action timestamp t0 captured before the call.",
          steps: [
            { action: "Perform the API action; note the ID and t0", layer: "ACO API", expected: "2xx; object ID returned", tool: "pytest + requests" },
            { action: "SELECT the row by ID", layer: "PostgreSQL", expected: "Exactly one row", tool: "psycopg query" },
            { action: "Compare columns to the request body", layer: "PostgreSQL", expected: "Name, type and state as expected", tool: "psycopg + assert" },
            { action: "Check timestamps", layer: "PostgreSQL", expected: "t0 ≤ updated_at ≤ now, compared in UTC", tool: "psycopg query" },
            { action: "Check foreign keys", layer: "PostgreSQL", expected: "Parent rows (blueprint, device) exist", tool: "psycopg JOIN query" }
          ],
          checklist: [
            "Queries are read-only",
            "No duplicate rows for one action",
            "Timestamps correlate with API logs"
          ]
        },
        {
          group: "fabric",
          name: "Verify the change on the fabric with gNMI",
          preconditions: "DB shows the change as applied; gNMI access to the leaves.",
          steps: [
            { action: "gNMI Get the changed config paths", layer: "Fabric", expected: "Values equal the intent", tool: "pygnmi Get" },
            { action: "Check BGP sessions", layer: "Fabric", expected: "All Established; prefix counts as designed", tool: "pygnmi Get" },
            { action: "Check EVPN routes and MACs", layer: "Fabric", expected: "Type 2 / Type 5 routes in the right VRF only", tool: "CLI / pygnmi Get" },
            { action: "Check VXLAN VTEP peers", layer: "Fabric", expected: "Every leaf sees the remote VTEPs for the VNI", tool: "CLI / pygnmi Get" }
          ],
          checklist: [
            "Device state matches DB and intent",
            "No unexpected BGP flaps during the change",
            "No cross-tenant routes or MACs"
          ]
        },
        {
          group: "fabric",
          name: "Check PFC pause and drop counters under load",
          preconditions: "RoCEv2 QoS deployed; nccl-tests or perftest ready; baseline available.",
          steps: [
            { action: "Snapshot counters before the run", layer: "Fabric", expected: "Baseline counters saved", tool: "pygnmi Get" },
            { action: "Run all_reduce_perf across nodes", layer: "Workload", expected: "busbw within baseline tolerance", tool: "nccl-tests" },
            { action: "Stream counters during the run", layer: "Fabric", expected: "ECN marks present; PFC pauses bounded", tool: "pygnmi Subscribe / Prometheus" },
            { action: "Snapshot counters after the run", layer: "Fabric", expected: "Lossless-queue drop delta = 0", tool: "pygnmi Get" }
          ],
          checklist: [
            "Zero drops on the lossless queue",
            "No PFC watchdog or pause-storm events",
            "Benchmark result and counters stored together"
          ]
        }
      ]
    }
  ]
};
