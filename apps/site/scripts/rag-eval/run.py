#!/usr/bin/env python3
"""Offline RAGAS runner.

The golden set is intentionally separate from production RAG data. This command
validates the dataset now and runs RAGAS once answers and contexts are filled in.
"""

import argparse
import json
import sys
from pathlib import Path

REQUIRED = {"question", "answer", "contexts", "ground_truth"}


def load_dataset(path: Path):
    data = json.loads(path.read_text())
    if not isinstance(data, list) or not data:
        raise ValueError("dataset must be a non-empty JSON array")
    for index, row in enumerate(data, 1):
        if not isinstance(row, dict) or REQUIRED - row.keys():
            raise ValueError(f"row {index} must contain {sorted(REQUIRED)}")
        if not isinstance(row["contexts"], list):
            raise ValueError(f"row {index}: contexts must be an array")
    return data


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset", nargs="?", default="scripts/rag-eval/dataset.json")
    args = parser.parse_args()
    path = Path(args.dataset)
    if not path.exists():
        print(f"dataset not found: {path}")
        print("copy dataset.example.json to dataset.json and fill answer, contexts, and ground_truth")
        return 2
    data = load_dataset(path)
    incomplete = sum(not row["answer"] or not row["contexts"] or not row["ground_truth"] for row in data)
    print(f"dataset ok: {len(data)} rows")
    if incomplete:
        print(f"RAGAS skipped: {incomplete} rows still need answer, contexts, or ground_truth")
        return 0
    try:
        from datasets import Dataset
        from ragas import evaluate
        from ragas.metrics import answer_relevancy, context_precision, context_recall, faithfulness
    except ImportError as error:
        print(f"RAGAS dependencies unavailable: {error}")
        print("install the optional evaluator environment before running a full evaluation")
        return 3
    result = evaluate(Dataset.from_list(data), metrics=[context_precision, context_recall, faithfulness, answer_relevancy])
    print(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
