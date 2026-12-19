"""Names of tools and qualifications, with the spellings (English and Persian) people use for them.

One table serves three readers: finding requirements in a job text without AI, matching them with a
person's facts, and the Fact Lock, which refuses any of these names the person never mentioned.
"""

import re
from functools import lru_cache

DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩٪٫٬يك", "01234567890123456789%.,یک")

# canonical name | other spellings
_TOOLS = """
Python|پایتون
FastAPI|فست‌ای‌پی‌آی
Django|جنگو
Flask|فلسک
Java|جاوا
Spring|Spring Boot|اسپرینگ
Kotlin|کاتلین
Scala
JavaScript|جاوااسکریپت|جاوا اسکریپت
TypeScript|تایپ‌اسکریپت|تایپ اسکریپت
Node.js|NodeJS|نود جی‌اس
React|React.js|ReactJS|ری‌اکت|ریکت
React Native
Next.js|NextJS|نکست جی‌اس
Vue|Vue.js|VueJS|ویو جی‌اس
Angular|انگولار
Svelte
Tailwind|Tailwind CSS
HTML
CSS
Golang|Go lang
Rust
Ruby
Ruby on Rails|Rails
PHP|پی‌اچ‌پی
Laravel|لاراول
C++|سی پلاس پلاس
C#|سی شارپ
.NET|dotnet|دات‌نت|دات نت
Swift|سوئیفت
Flutter|فلاتر
Android|اندروید
iOS
SQL|اس‌کیوال
PostgreSQL|Postgres|پستگرس
MySQL|مای‌اس‌کیوال
SQL Server|MSSQL
Oracle|اوراکل
MongoDB|مونگو
Redis|ردیس
Elasticsearch|الستیک
Cassandra
ClickHouse|کلیک‌هاوس
Kafka|Apache Kafka|کافکا
RabbitMQ|ربیت
Docker|داکر
Kubernetes|k8s|کوبرنتیز|کوبرنتیس
Helm
Terraform|ترافرم
Ansible|انسیبل
Jenkins|جنکینز
GitHub Actions
GitLab CI|GitLab
Git|گیت
Linux|لینوکس
Nginx
AWS|Amazon Web Services
Azure
GCP|Google Cloud
Prometheus
Grafana|گرافانا
GraphQL
gRPC
REST|RESTful
CI/CD
Microservices|Microservice|میکروسرویس|مایکروسرویس
Machine learning|یادگیری ماشین
Deep learning|یادگیری عمیق
PyTorch
TensorFlow
scikit-learn
Pandas|پانداس
NumPy
Spark|Apache Spark
Airflow
Tableau
Power BI|پاور بی‌آی
Excel|اکسل
Photoshop|فتوشاپ
Illustrator|ایلاستریتور
Figma|فیگما
Sketch
SEO|سئو
Google Analytics
Salesforce
Jira|جیرا
Scrum|اسکرام
Agile|چابک
SAP
AutoCAD|اتوکد
SolidWorks|سالیدورکس
MATLAB|متلب
Selenium|سلنیوم
Database optimization|بهینه‌سازی پایگاه داده
"""
_QUALIFICATIONS = """
English|انگلیسی
German|آلمانی
French|فرانسوی
Arabic|عربی
Turkish|ترکی
PMP
CISSP
CCNA
IELTS|آیلتس
TOEFL|تافل
"""


def fold(text: str) -> str:
    """One spelling of digits, letters and joiners, in lower case, for comparing."""
    return re.sub(r"\s+", " ", text.translate(DIGITS).replace("\u200c", "")).lower()


@lru_cache(maxsize=1)
def _table() -> list[tuple[re.Pattern[str], str, str]]:
    rows = []
    for category, block in (("skill", _TOOLS), ("qualification", _QUALIFICATIONS)):
        for line in block.strip().splitlines():
            names = line.split("|")
            spellings = sorted({fold(n) for n in names}, key=len, reverse=True)
            joined = "|".join(re.escape(s) for s in spellings)
            # whole words only: "Java" is not in "JavaScript", "Git" is not in "digital"
            pattern = re.compile(rf"(?<![\w+#.])(?:{joined})(?![\w+#]|\.\w)")
            rows.append((pattern, names[0], category))
    return rows


def find_terms(text: str) -> dict[str, str]:
    """``{canonical name: category}`` of every known name in ``text``."""
    folded = fold(text)
    return {name: category for pattern, name, category in _table() if pattern.search(folded)}


def mentions(text: str, name: str) -> bool:
    """Whether ``text`` names ``name``, in any spelling the table knows or literally."""
    known = find_terms(name)
    if known and known.keys() <= find_terms(text).keys():
        return True
    return bool(re.search(rf"(?<![\w+#]){re.escape(fold(name))}(?![\w+#])", fold(text))) if name.strip() else False
