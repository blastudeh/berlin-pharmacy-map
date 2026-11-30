"""Answer assignment questions using the current dashboard table."""
import re

import pandas as pd


EXAMPLES = (
    "How many mapped places are shown?",
    "Which areas have zero mapped places?",
    "Which areas tie at the minimum defined rate?",
    "Which three areas have the highest value?",
    "What do the data quality checks show?",
)


def answer(question, table, key, source, indicator, quality):
    q = question.casefold()
    names = table[key].astype(str)
    count_only = "just the number" in q
    if "quality" in q or "reliable" in q:
        checks = [f"- {label}: {result}" for label, result in quality.itertuples(index=False, name=None)]
        return "Checks for the complete source, before category filtering:\n\n" + "\n".join(checks) + "\n\nA low mapped count can reflect incomplete OpenStreetMap coverage."

    codes = re.findall(r"\b\d{5}\b", q)
    if codes:
        if key != "PLZ":
            return "Choose Postal code (PLZ) under Compare areas by to look up a postcode."
        rows = []
        for code in dict.fromkeys(codes):
            match = table.loc[names == code]
            if match.empty:
                rows.append(f"{code}: outside the current table.")
                continue
            row = match.iloc[0]
            value = "unavailable" if pd.isna(row["value"]) else f'{row["value"]:.2f}'
            rows.append(f'{code}: {int(row["count"])} mapped places. {indicator}: {value}.')
        return "\n\n".join(rows)

    if re.search(r"\b(zero|no|without)\b", q) and re.search(r"area|district|postcode|postal|zip|plz", q):
        zero = table["value"].eq(0) if "rate" in q and "threshold" not in q else table["count"].eq(0)
        areas = sorted(names[zero])
        if count_only:
            return str(len(areas))
        return f"{len(areas)} areas match" + (": " + ", ".join(areas) if areas else "") + "."

    lower = re.search(r"\b(minimum|lowest|fewest|bottom|least)\b", q)
    higher = re.search(r"\b(maximum|highest|most|top|largest)\b", q)
    if lower or higher:
        column = "count" if re.search(r"\b(fewest|most|count)\b", q) and not re.search(r"rate|per |value|indicator|population", q) else "value"
        ranked = table.dropna(subset=[column]).sort_values([column, key], ascending=[bool(lower), True])
        if ranked.empty:
            return "No area has a defined value for this measure."
        limit = re.search(r"\b(one|two|three|four|five|ten|\d+)\s+(?:areas?|postal|postcodes?|districts?|highest|lowest|values?)\b|\b(?:top|bottom)\s+(\d+)\b", q)
        words = dict(one=1, two=2, three=3, four=4, five=5, ten=10)
        if limit:
            n = limit.group(1) or limit.group(2)
            result = ranked.head(words[n] if n in words else int(n))
        else:
            result = ranked.loc[ranked[column].eq(ranked.iloc[0][column])]
        label = "Mapped count" if column == "count" else indicator
        return label + "\n\n" + "\n".join(f"- {area}: {value:g}" for area, value in result[[key, column]].itertuples(index=False, name=None))

    if re.search(r"how many|total|number of", q) and re.search(r"mapped|objects?|places?|shown|pharmac|clinics?|restaurants?|supermarkets?|cafes?|playgrounds?|stations?|fast food", q):
        if re.search(r"\b(in|near|within)\b", q) and not re.search(r"in (this|the current|the assigned|berlin)", q):
            return "For a location-specific count, choose the area in the comparison table or enter its five-digit postcode."
        total = int(table["count"].sum())
        return str(total) if count_only else f"{source} in the current selection: {total:,} mapped places in assigned areas."
    return "I can look up a postcode or answer questions like these:\n\n" + "\n".join("- " + item for item in EXAMPLES)


def render_chat(table, key, source, category, indicator, quality):
    import streamlit as st

    st.divider()
    st.subheader("Chat assistant")
    st.caption("Built-in assistant · Answers from the current dashboard data. Try a question below or enter a postcode.")
    view = (key, source, category, indicator)
    if st.session_state.get("assistant_view") != view:
        st.session_state.assistant_view = view
        st.session_state.builtin_messages = []
    messages = st.session_state.builtin_messages
    if st.button("Clear chat"):
        messages.clear()
    suggestion = st.selectbox("Example question", EXAMPLES)
    selected = st.button("Ask example")
    for role, message in messages:
        st.chat_message(role).markdown(message)
    typed = st.chat_input("Ask a question about the data ...")
    question = suggestion if selected else typed
    if question:
        reply = answer(question, table, key, source, indicator, quality)
        for role, message in (("user", question), ("assistant", reply)):
            messages.append((role, message))
            st.chat_message(role).markdown(message)
