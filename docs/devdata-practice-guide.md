# DevData Practice

[DevData Practice](https://devdata.impactmojo.in/) gives you datasets to learn on. They look like household surveys, trials, and health, school and farm records, with the gaps and errors that field data have. Everything in them is dummy data, and no real person is in it. It is free.

| | |
|---|---|
| Generators | 36 |
| Rows, all together | More than 840,000 |
| Formats | CSV and Parquet |
| Answer key | Yes, for the effects that were built in |

## How to use it

1. Choose a dataset by subject or by the method you want to practise.
2. Read its columns and the exercise.
3. Run the command shown on the page. You need Python. If you do not use Python, ask a colleague to make the files once and share them.
4. Do the analysis, then compare your estimate with the answer key.

In some columns `-1` means that the question did not apply. Drop those rows before you take an average.

## In teaching

- Give everybody the same trial data and compare estimates before you open the key.
- Ask for the data problems first. Marks go to people who find the missing values before they run a model.
- Never let a result from this data into a report. It describes nothing.

## Related

- [Visualization Cookbook](visualization-cookbook-guide.md), which draws its charts from this data
- [Dataverse](dataverse-guide.md), for real data
