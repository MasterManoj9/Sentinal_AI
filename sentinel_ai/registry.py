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
    "address": r"(?:address|पता|చిరునామా)[: ]+[^\n;]{4,80}",
    "internal": r"\b(?:confidential|internal only|trade secret|गोपनीय|రహస్యం).*",
    "ambiguous": r"\b(?:possibly sensitive|needs review|unclassified record).*",
    "employment": r"(?:salary|वेतन|జీతం)[: ]+[^\n;]+",
}

# Capture only the name. Keep offsets relative to the original Unicode string.
WORD = r"(?-i:\p{Lu}[\p{L}\p{M}’'-]+)"
NAME = rf"({WORD}(?:[ \t]+{WORD}){{0,2}}|[\p{{Telugu}}\p{{Devanagari}}\p{{M}}]+|[a-z]{{2,}}(?:[ \t]+(?!(?:and|is|with|for|to|at|from|has|in|on)\b)[a-z]{{2,}})?)"
NAMES = {
    "patient_name": r"\bpatient(?: name)?",
    "employee_name": r"\bemployee(?: name)?",
    "doctor_name": r"\b(?:Dr\.?|doctor|physician)",
    "customer_name": r"\bcustomer(?: name)?",
    "student_name": r"\bstudent(?: name)?",
    "person_name": r"(?:\b(?:name(?: is)?|Mr\.?|Mrs\.?|Ms\.?)|मेरा नाम|नाम|నా పేరు|పేరు)",
}
DOMAINS = {
    "PERSONAL_INFORMATION": "person_name employee_name customer_name employee dob organization sap",
    "HEALTH_INFORMATION": "patient_name doctor_name diagnosis prescription medical_record_number",
    "FINANCIAL_INFORMATION": "upi ifsc account_number employment",
    "GOVERNMENT_IDENTIFIER": "pan aadhaar gstin passport licence ssn certificate_license vehicle_id",
    "CORPORATE_CONFIDENTIAL": "internal",
    "EDUCATIONAL_INFORMATION": "student student_name",
    "CONTACT_INFORMATION": "email phone address postal",
    "NETWORK_IDENTIFIER": "device_id ip_address url",
}
LABELS = dict(email="EMAIL_ADDRESS", phone="PHONE_NUMBER", address="POSTAL_ADDRESS",
              dob="DATE_OF_BIRTH", diagnosis="MEDICAL_DIAGNOSIS", upi="UPI_ID",
              account_number="BANK_ACCOUNT", employee="EMPLOYEE_ID", student="STUDENT_ID",
              internal="INTERNAL_DOCUMENT")


def classify(kind, value):
    if kind == "secret":
        v = value.lower()
        if v.startswith(("password", "passwd")):
            return "PASSWORD", "AUTHENTICATION_CREDENTIAL"
        if v.startswith(("authorization", "bearer", "token", "eyj")):
            return "AUTHENTICATION_TOKEN", "AUTHENTICATION_CREDENTIAL"
        return ("PRIVATE_KEY" if "private" in v else "API_CREDENTIAL"), "DEVELOPER_SECRET"
    return LABELS.get(kind, kind.upper()), next(
        (domain for domain, kinds in DOMAINS.items() if kind in kinds.split()), "AMBIGUOUS_INFORMATION")
