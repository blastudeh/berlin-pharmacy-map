
# Week 2 – Project Review

## Berlin Pharmacy Map

### Team Contributions

All team members contributed to the project.

- [Tugba Aydin – Contribution](Tugba_Aydin_Contribution.pdf)
- [Muhammad Hammad Siddiqui – Contribution and Figma](Muhammad_Hammad_Siddiqui_Contribution_Figma.pdf)
- [Usama Javed Abbasi – Contribution](Usama_Javed_Abbasi_Contribution.pdf)
- Okum Udeh – Implementation, architecture, testing and project integration.

## Domain-Driven Design (DDD)

The project introduces four bounded-context packages:

- Data Acquisition
- Geo Analysis
- Visualization
- Shared

Two existing calculation functions were extracted from
core/analysis.py into the domain layer:

osm_berlin/geo_analysis/domain/indicators.py

The functions are:

- per_10k_residents()
- per_km2()

## Characterisation Testing

Six characterisation tests were used to protect the
existing population indicator behaviour.

All six passed before and after refactoring,
according to the recorded project results.

## Unit Testing

Eleven domain unit tests were added:

- Six population indicator unit tests.
- Five area indicator unit tests.

| Test category | Documented passes |
|---|---:|
| Characterisation tests | 6 |
| Population unit tests | 6 |
| Area unit tests | 5 |
| Total | 17 |

## Lessons Learned

Both population and area calculations existed in
analysis.py before restructuring.

However, the initial characterisation tests focused
only on the population indicator.

When both calculations were extracted into
indicators.py, dedicated unit tests were added
for both functions.

The area calculation was not a new feature.
It was existing functionality moved into the
domain layer.

This revealed a limitation in the initial
characterisation test coverage.

## Future Improvements

1. Add dedicated area characterisation tests.
2. Add tests for the raw pharmacy count indicator.
3. Introduce automated testing using GitHub Actions.
4. Continue developing the bounded-context packages.
5. Improve separation between domain, application
   and infrastructure responsibilities.
6. Run regression tests before and after every
   major restructuring change.

An improved testing approach could include eleven
characterisation tests and eleven unit tests.

This would give a hypothetical total of 22 tests.
The actual documented Week 2 result remains 17.

## Verification Commands

Install pytest:

    python -m pip install pytest

Run the tests:

    python -m pytest tests/ -v

Validate the dataset:

    python validate.py --snapshot

Start the application:

    python -m streamlit run main.py

## Source Code and Evidence

- [Analysis](../core/analysis.py)
- [Domain Indicators](../osm_berlin/geo_analysis/domain/indicators.py)
- [Characterisation Tests](../tests/test_analysis.py)
- [Domain Unit Tests](../tests/geo_analysis/domain/test_indicators.py)
- [AI Usage Declaration](AI_USAGE.md)
- [Project README](../README.md)

## Conclusion

The Week 2 restructuring preserved the tested
population indicator behaviour and improved
the separation and testability of domain logic.

The project documentation records 17 passing tests.
A fresh execution is recommended before final
submission.
