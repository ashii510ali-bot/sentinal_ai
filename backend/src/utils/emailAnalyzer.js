
const getSenderAnalysis = (senderEmail) => {
  // --------------------------------------------------
  // Missing sender email
  // --------------------------------------------------

  if (
    !senderEmail ||
    typeof senderEmail !== "string" ||
    !senderEmail.trim()
  ) {
    return {
      valid: false,
      senderEmail: null,
      senderDomain: null,
      score: 0,
      status: "not_provided",
      reviewRequired: true,
      findings: [
        "Sender email was not provided. Sender identity could not be verified.",
      ],
    };
  }

  const email = senderEmail.trim().toLowerCase();

  // --------------------------------------------------
  // Validate email format
  // --------------------------------------------------

  const emailPattern =
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

  if (email.length > 254 || !emailPattern.test(email)) {
    return {
      valid: false,
      senderEmail: email,
      senderDomain: null,
      score: 25,
      status: "invalid",
      reviewRequired: true,
      findings: [
        "Sender email address has an invalid format.",
      ],
    };
  }

  const domain = email.split("@")[1];

  const findings = [];
  let score = 0;
  let reviewRequired = false;

  // --------------------------------------------------
  // Known disposable email domains
  // --------------------------------------------------

  const suspiciousDomains = [
    "tempmail.com",
    "guerrillamail.com",
    "mailinator.com",
    "10minutemail.com",
  ];

  // --------------------------------------------------
  // Common public email providers
  // --------------------------------------------------

  const trustedPublicProviders = [
    "gmail.com",
    "outlook.com",
    "hotmail.com",
    "yahoo.com",
    "icloud.com",
  ];

  // --------------------------------------------------
  // Disposable domain detection
  // --------------------------------------------------

  const isDisposableDomain = suspiciousDomains.some(
    (suspiciousDomain) =>
      domain === suspiciousDomain ||
      domain.endsWith(`.${suspiciousDomain}`)
  );

  if (isDisposableDomain) {
    score += 25;
    reviewRequired = true;

    findings.push(
      "Sender uses a known disposable email service."
    );
  }

  // --------------------------------------------------
  // Public provider detection
  // --------------------------------------------------

  if (trustedPublicProviders.includes(domain)) {
    reviewRequired = true;

    findings.push(
      "Sender uses a public email provider. This does not independently verify the sender's identity."
    );
  }

  // --------------------------------------------------
  // Punycode detection
  // --------------------------------------------------

  const domainLabels = domain.split(".");

  if (
    domainLabels.some((label) =>
      label.startsWith("xn--")
    )
  ) {
    score += 20;
    reviewRequired = true;

    findings.push(
      "Sender domain contains an internationalized/punycode label. Verify the domain carefully."
    );
  }

  // --------------------------------------------------
  // Unusually long number sequence
  // --------------------------------------------------

  if (/\d{5,}/.test(domain)) {
    score += 10;
    reviewRequired = true;

    findings.push(
      "Sender domain contains an unusually long number sequence."
    );
  }

  // --------------------------------------------------
  // Unusually long domain
  // --------------------------------------------------

  if (domain.length > 40) {
    score += 10;
    reviewRequired = true;

    findings.push(
      "Sender domain is unusually long."
    );
  }

  // --------------------------------------------------
  // No obvious suspicious patterns
  // --------------------------------------------------

  if (findings.length === 0) {
    findings.push(
      "No obvious suspicious sender pattern was detected. Domain ownership and sender identity are not independently verified."
    );
  }

  // --------------------------------------------------
  // Final sender assessment
  // --------------------------------------------------

  return {
    valid: true,
    senderEmail: email,
    senderDomain: domain,
    score: Math.min(score, 100),
    status: "provided",
    reviewRequired,
    findings,
  };
};

export default getSenderAnalysis;
