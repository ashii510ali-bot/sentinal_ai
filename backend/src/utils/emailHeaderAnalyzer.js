
const AUTH_STATUSES = [
  "pass",
  "fail",
  "softfail",
  "neutral",
  "none",
  "temperror",
  "permerror",
];

const analyzeEmailHeaders = (rawHeaders) => {
  // --------------------------------------------------
  // Missing headers
  // --------------------------------------------------

  if (
    !rawHeaders ||
    typeof rawHeaders !== "string" ||
    !rawHeaders.trim()
  ) {
    return {
      score: 0,
      authentication: {
        spf: "not_provided",
        dkim: "not_provided",
        dmarc: "not_provided",
      },
      authenticationResults: null,
      receivedSpf: null,
      findings: [
        "Email headers were not provided. Authentication could not be verified.",
      ],
      source: "No email headers supplied",
      verified: false,
      reviewRequired: true,
    };
  }

  // --------------------------------------------------
  // Normalize and unfold headers
  // --------------------------------------------------

  const headers = rawHeaders
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\n[ \t]+/g, " ");

  const headerLines = headers.split("\n");

  const authenticationLines = headerLines.filter(
    (line) =>
      /^authentication-results\s*:/i.test(line)
  );

  const receivedSpfLines = headerLines.filter(
    (line) =>
      /^received-spf\s*:/i.test(line)
  );

  // Keep the first Authentication-Results header.
  // Supplied headers are evidence, not independently trusted.
  const authenticationResults =
    authenticationLines.length > 0
      ? authenticationLines[0].replace(
          /^authentication-results\s*:/i,
          ""
        ).trim()
      : "";

  const receivedSpf =
    receivedSpfLines.length > 0
      ? receivedSpfLines[0].replace(
          /^received-spf\s*:/i,
          ""
        ).trim()
      : "";

  // --------------------------------------------------
  // Normalize authentication status
  // --------------------------------------------------

  const normalizeStatus = (value) => {
    const status = String(value || "")
      .trim()
      .toLowerCase();

    return AUTH_STATUSES.includes(status)
      ? status
      : "not_found";
  };

  // --------------------------------------------------
  // Parse Authentication-Results
  // Example: spf=pass; dkim=pass; dmarc=fail
  // --------------------------------------------------

  const getAuthenticationStatus = (type) => {
    if (!authenticationResults) {
      return "not_provided";
    }

    const pattern = new RegExp(
      `(?:^|[;\\s])${type}\\s*=\\s*(pass|fail|softfail|neutral|none|temperror|permerror)\\b`,
      "i"
    );

    const match = authenticationResults.match(pattern);

    if (!match) {
      return "not_found";
    }

    return normalizeStatus(match[1]);
  };

  // --------------------------------------------------
  // Parse Received-SPF
  // Example: Received-SPF: pass (google.com: ...)
  // --------------------------------------------------

  const getReceivedSpfStatus = () => {
    if (!receivedSpf) {
      return "not_provided";
    }

    const match = receivedSpf.match(
      /^\s*(pass|fail|softfail|neutral|none|temperror|permerror)\b/i
    );

    if (!match) {
      return "not_found";
    }

    return normalizeStatus(match[1]);
  };

  // --------------------------------------------------
  // Prefer Authentication-Results SPF when available
  // --------------------------------------------------

  const spfFromAuthentication =
    getAuthenticationStatus("spf");

  const spfFromReceivedHeader =
    getReceivedSpfStatus();

  const spf =
    ![
      "not_provided",
      "not_found",
    ].includes(spfFromAuthentication)
      ? spfFromAuthentication
      : spfFromReceivedHeader;

  const authentication = {
    spf,
    dkim: getAuthenticationStatus("dkim"),
    dmarc: getAuthenticationStatus("dmarc"),
  };

  // --------------------------------------------------
  // Analyze authentication results
  // --------------------------------------------------

  const findings = [];

  let score = 0;
  let reviewRequired = false;

  const checks = [
    {
      name: "SPF",
      status: authentication.spf,
      weight: 25,
    },
    {
      name: "DKIM",
      status: authentication.dkim,
      weight: 25,
    },
    {
      name: "DMARC",
      status: authentication.dmarc,
      weight: 30,
    },
  ];

  checks.forEach((check) => {
    switch (check.status) {
      case "fail":
        score += check.weight;
        reviewRequired = true;

        findings.push(
          `${check.name} authentication reports FAIL.`
        );
        break;

      case "softfail":
        score += 15;
        reviewRequired = true;

        findings.push(
          `${check.name} authentication reports SOFTFAIL.`
        );
        break;

      case "permerror":
        score += 10;
        reviewRequired = true;

        findings.push(
          `${check.name} authentication reports a permanent error.`
        );
        break;

      case "temperror":
        reviewRequired = true;

        findings.push(
          `${check.name} authentication check reports a temporary error.`
        );
        break;

      case "neutral":
        reviewRequired = true;

        findings.push(
          `${check.name} authentication returned a neutral result.`
        );
        break;

      case "none":
      case "not_found":
      case "not_provided":
        reviewRequired = true;

        findings.push(
          `${check.name} authentication result is unavailable.`
        );
        break;

      case "pass":
        findings.push(
          `${check.name} authentication reports PASS.`
        );
        break;

      default:
        reviewRequired = true;

        findings.push(
          `${check.name} authentication status could not be determined.`
        );
    }
  });

  // --------------------------------------------------
  // Final assessment
  // --------------------------------------------------

  if (findings.length === 0) {
    findings.push(
      "No email authentication information was found."
    );

    reviewRequired = true;
  }

  findings.push(
    "Authentication results were extracted from user-supplied headers and have not been independently verified."
  );

  return {
    score: Math.min(score, 100),

    authentication,

    authenticationResults:
      authenticationResults || null,

    receivedSpf:
      receivedSpf || null,

    findings,

    source: "User-supplied email headers",

    verified: false,

    reviewRequired,
  };
};

export default analyzeEmailHeaders;
