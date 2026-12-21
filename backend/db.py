import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, Column, Integer, Text, DateTime
from sqlalchemy.orm import declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///train_notifier.db")
engine = create_engine(DATABASE_URL)
Base = declarative_base()

class DelayEvent(Base):
    __tablename__ = "delay_events"

    id = Column(Integer, primary_key=True)
    line = Column(Text)
    status = Column(Text)
    message = Column(Text)
    started_at = Column(DateTime(timezone=True))
    ended_at = Column(DateTime(timezone=True), nullable=True)
    last_seen_at = Column(DateTime(timezone = True))


if __name__ == "__main__":
    Base.metadata.create_all(engine)
    print("Database created")