from pymongo import MongoClient, ASCENDING
from pymongo.errors import PyMongoError
from app.core.config import MONGODB_DATABASE, MONGODB_URI

client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
database = client[MONGODB_DATABASE]
readings_collection = database["readings"]
readings_collection.create_index([("id", ASCENDING)], unique=True)

def check_database_connection():
    """Raise an error if MongoDB cannot be reached."""
    client.admin.command("ping")

def close_database_connection():
    client.close()
