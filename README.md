<img src="site/logo.svg" width="72" alt="Tunggu Dulu logo">

# Tunggu Dulu

**[Open the checker](https://mloqiii.github.io/tunggu-dulu/)**

Got a strange message? *Tunggu dulu* ("hold on first"). Paste it in to see the signs of a scam, why each one matters and what to do next, in Malay or English. Made for parents, older people and anyone who has been rushed by a message.

## What it does
- Looks for 27 warning signs, even in short messages like "give me 300". Examples are a request for a TAC, a link that is not on the official list, a "new number" from your child, or an APK file
- Highlights the words that caused the warning and explains each one in plain language
- Never says a message is safe. If nothing is found, it says so and still shows how to check
- Shows what to do if you already clicked or paid, starting with the 997 scam line
- **Private:** messages are checked on your device. The page's security policy blocks it from sending data anywhere

## How accurate is it?
The test messages were written before the rules. Half were used to improve the rules, and the other half stayed hidden until the first version was finished. Later changes were checked against them again, with the same result.

| Hidden test | Messages | Strong warning | Mild warning | No warning |
|---|---|---|---|---|
| Scams (Malay and English) | 24 | 20 | 3 | 1 |
| Genuine messages (Malay and English) | 24 | 0 | 1 | 23 |
| Real everyday chats (English) | 860 | 0 | 6 | 854 |

The one it missed was a friendly "wrong number" chat that leads to an investment scam later.

**Limits:** the scam and Malay examples were written for this project from scams reported by Malaysian police and media, so real ones may be harder to catch. The everyday chats are from the UCI SMS Spam Collection, which is in English and from before 2012. Old UK prize and ringtone spam in that collection is mostly not flagged, because the rules target scams reported in Malaysia. The checker reads words only: it cannot confirm a sender, open a link or check a bank account.

## Why rules and not a trained model?
I found no reliable public set of real Malay scam messages to train on. Rules can also explain every warning, which matters more here than a score.

## Run it
```bash
node --test test/checker.test.mjs   # tests
node test/evaluate.mjs hidden       # accuracy on the hidden half
python -m http.server -d site       # then open http://localhost:8000
```

Advice is based on [NFCC](https://nfcc.jpm.gov.my/index.php/en/about-nsrc) guidance. Real chats: Almeida and Hidalgo, [SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/sms+spam+collection) (CC BY 4.0). This is an independent project, not a police, bank or government service.

**Muhammad Luqman** · [LinkedIn](https://linkedin.com/in/luqman-rose)
