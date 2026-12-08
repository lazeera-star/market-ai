from dotenv import load_dotenv
from services.seed import seed_demo_data, seed_for_business

__all__ = ["seed_demo_data", "seed_for_business"]


def main() -> None:
    load_dotenv()
    seed_demo_data()
    print("Seeded sample MarketMate AI data (demo@marketmate.in / demo12345).")


if __name__ == "__main__":
    main()
