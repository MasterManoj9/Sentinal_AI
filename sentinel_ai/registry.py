INDIA = {
    "aadhaar": r"\b[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}\b",
    "pan": r"\b[A-Z]{5}\d{4}[A-Z]\b",
    "gstin": r"\b\d{2}[A-Z]{5}\d{4}[A-Z]\wZ\w\b",
    "upi": r"[\w.-]+@[\w-]+(?![\w.-])",
    "ifsc": r"\b[A-Z]{4}0[A-Z0-9]{6}\b",
    "phone": r"(?<!\d)(?:\+?91[- ]?)?[6-9]\d{4}[ -]?\d{5}\b",
    "passport": r"\b[A-Z]\d{7}\b",
    "licence": r"\b[A-Z]{2}[- ]?\d{2}[- ]?\d{11}\b",
    "account_number": r"\b(?:bank account|a/c|acct|account)(?: number| no\.?)?[: #]+\d{6,20}",
    "employee": r"\bemp(?:loyee)?(?: id)?[ :#-]+\d{3,12}",
    "student": r"\b(?:registration|student|roll|reg)(?: no| id| number)?[ :#-]+[\w-]*\d{3,}",
    "sap": r"\bsap(?: id)?[ :#-]+\d{5,12}",
    "postal": r"\b(?:pin(?:code)?|postal code)[ :-]+[1-9]\d{5}",
    "secret": r"(?:api[_ -]?key|secret|password|passwd|token|authorization|bearer|private_key)[\"' :=]+[^\s]+|-----BEGIN [\w ]*PRIVATE KEY-----|(?:postgres(?:ql)?|mysql|mongodb|redis)://\S+|(?:AKIA|ASIA)[A-Z0-9]{16}|(?:sk-|ghp_|github_pat_|eyJ)[\w.-]{10,}",
}
CONTEXT = {
    "patient_name": r"(?:मेरा नाम|नाम|నా పేరు|పేరు|my name is|employee|patient)[ :]+[^\d,.;\n]{2,60}",
    "address": r"(?:address|पता|చిరునామా)[: ]+[^\n;]{4,80}",
    "internal": r"\b(?:confidential|internal only|trade secret|गोपनीय|రహస్యం).*",
    "ambiguous": r"\b(?:possibly sensitive|needs review|unclassified record).*",
    "employment": r"(?:salary|वेतन|జీతం)[: ]+[^\n;]+",
}
