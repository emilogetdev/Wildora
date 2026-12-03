const nacl = require("tweetnacl");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).send("Method Not Allowed");
  }

  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKey) {
    return res.status(500).send("Missing DISCORD_PUBLIC_KEY environment variable");
  }

  const signature = req.headers["x-signature-ed25519"];
  const timestamp = req.headers["x-signature-timestamp"];
  if (!signature || !timestamp) {
    return res.status(401).send("Missing Discord signature headers");
  }

  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const rawBody = Buffer.concat(chunks);
    const valid = nacl.sign.detached.verify(
      Buffer.concat([Buffer.from(timestamp), rawBody]),
      Buffer.from(signature, "hex"),
      Buffer.from(publicKey, "hex")
    );

    if (!valid) return res.status(401).send("Invalid request signature");

    const interaction = JSON.parse(rawBody.toString("utf8"));

    // Discord sends PING when validating the Interactions Endpoint URL.
    if (interaction.type === 1) {
      return res.status(200).json({ type: 1 });
    }

    // Minimal example slash command. Add further commands here.
    if (interaction.type === 2 && interaction.data?.name === "ping") {
      return res.status(200).json({
        type: 4,
        data: { content: "🏓 MD RP Bot ist online!" }
      });
    }

    return res.status(200).json({
      type: 4,
      data: {
        content: "Diese Interaktion ist noch nicht eingerichtet.",
        flags: 64
      }
    });
  } catch (error) {
    console.error("Discord interaction error:", error);
    return res.status(400).send("Invalid interaction payload");
  }
};

module.exports.config = {
  api: { bodyParser: false }
};
