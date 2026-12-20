package com.pathwise.backend.service;

import java.util.Locale;

/** Handle only simple stream identification. Leave eligibility and comparison questions to retrieval. */
final class SubjectStreamAnswer {
    private SubjectStreamAnswer() {}

    static String forQuestion(String question) {
        String q = question.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
        if (q.length() > 240 || q.matches(".*(eligib|university|cut.?off|z.score|instead|without|except|தகுதி|பல்கலை|மாற்றாக|සුදුසුකම්|විශ්වවිද්‍යාල).*")) {
            return null;
        }
        boolean maths = q.contains("combined mathematics") || q.contains("combined maths")
                || q.contains("இணைந்த கணித") || q.contains("சேர்ந்த கணித") || q.contains("සංයුක්ත ගණිත");
        boolean physics = q.contains("physics") || q.contains("பௌதிகவியல்") || q.contains("இயற்பியல்") || q.contains("භෞතික විද්‍යා");
        boolean chemistry = q.contains("chemistry") || q.contains("இரசாயனவியல்") || q.contains("வேதியியல்") || q.contains("රසායන විද්‍යා");
        if (!maths || !physics || !chemistry) return null;

        boolean tamil = q.contains("எந்த") && (q.contains("பிரிவ") || q.contains("துறை"));
        boolean sinhala = q.contains("ධාරාව") && (q.contains("කුම") || q.contains("මොක"));
        boolean english = q.matches(".*\\b(which|what) (a/l |al |advanced level )?stream\\b.*");
        if (!tamil && !sinhala && !english) return null;
        if (q.contains("in tamil") || q.contains("தமிழில்")) tamil = true;
        if (q.contains("in sinhala") || q.contains("සිංහලෙන්")) sinhala = true;
        if (q.contains("in english")) return "These three subjects belong to the Physical Science stream.";
        if (tamil) return "இந்த மூன்று பாடங்களும் பௌதிக விஞ்ஞானப் பிரிவைச் (Physical Science) சேர்ந்தவை.";
        if (sinhala) return "මෙම විෂයයන් තුන භෞතික විද්‍යා විෂය ධාරාවට (Physical Science) අයත් වේ.";
        return "These three subjects belong to the Physical Science stream.";
    }
}
