only change the PHI

| Step                                                                                                                  | What Happens                                                                                                           | Why It Creates Uniqueness                                                            |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **1. Input**                                                                                                          | You type: "Explain quantum physics in 3 sentences."                                                                    | The model sees this prompt as input.                                                 |
| **2. Context**                                                                                                        | Model looks at _all_ tokens in your prompt + previous conversation history (if any).                                   | Even small changes in context (e.g., adding "for a child")                           |
| change the output.                                                                                                    |
| **3. Probability Calculation**                                                                                        | For each next token (word), the model calculates: "How likely is _this_ word given the context?"                       | It picks a token with the \*\*highest                                                |
| probability\** (but *not* the *only\* one).                                                                           |
| **4. Sampling**                                                                                                       | **Here’s the magic**: The model uses **randomness** to pick _which_ token to choose from the probability distribution. | Example: If "quantum" has 3                                                          |
| possible next words (e.g., "entanglement", "superposition", "uncertainty"), the model _randomly_ picks one each time. |
| **5. Output**                                                                                                         | The chosen token becomes the next word in the response.                                                                | **This step repeats** 100+ times → **each run is a unique path** through the model’s |
| knowledge.                                                                                                            |

# --

| Step                                                             | What Happens                                                                                                      | Why Gradient Descent Matters                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **1. Training Data**                                             | Model sees millions of text examples (e.g., "The cat sat on the mat")                                             | Each example is a _sequence of tokens_ (words)                      |
| **2. Predicting Next Token**                                     | Model guesses the next token (e.g., "mat" → "the")                                                                | It calculates a _probability distribution_ over all possible tokens |
| **3. Loss Calculation**                                          | Model compares its prediction to the _actual_ next token (using **cross-entropy loss**)                           | **This is where gradient descent starts**                           |
| **4. Gradient Descent**                                          | The model _adjusts its weights_ to **reduce the loss** (i.e., make predictions _more certain_ for correct tokens) | **This is the magic**: It                                           |
| finds the "steepest downhill path" to lower error                |
| **5. Repeat**                                                    | After 100k+ iterations, the model learns to predict tokens with _low entropy_ (high confidence)                   | **Result**: When you run it later, it generates                     |
| outputs by _reducing entropy_ (choosing high-probability tokens) |
