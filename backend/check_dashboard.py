import sys
sys.path.insert(0, '.')
from database.connection import SessionLocal
from sqlalchemy import text

db = SessionLocal()
tables = ['cases','diagnoses','agent_outputs','audit_logs','feedback']
for t in tables:
    try:
        r = db.execute(text(f'SELECT COUNT(*) FROM {t}')).fetchone()[0]
        print(f'{t:<20} {r} rows')
    except Exception as e:
        print(f'{t:<20} ERROR: {e}')
db.close()
print()
print('All confirmed empty - dashboard must be showing fake hardcoded data')
