package com.pathwise.backend.service;

import com.pathwise.backend.dto.AdvisorChatResponse;
import java.util.List;
import java.util.Locale;

/** Reviewed short answers from the 2025/26 English handbook, independent of generative output. */
final class HandbookAnswers {
    private HandbookAnswers() {}

    static AdvisorChatResponse lookup(String question, String year) {
        if (year != null && !year.isBlank() && !AdmissionsCycle.matches(year)) return null;
        String q = question.toLowerCase(Locale.ROOT).replaceAll("[?!.,।]+$", "").strip().replaceAll("\\s+", " ");
        // Match only standalone grade questions. Personal profiles, comparisons and cutoffs go to retrieval.
        String answer;
        if (q.matches("(?:what (?:a/l |al )?(?:grades|subjects) (?:do i need|are required) for (?:a )?pharmacy(?: degree)?|"
                + "(?:what are (?:the )?)?(?:minimum |entry |admission )*requirements for pharmacy|"
                + "pharmacy (?:entry |admission |minimum )?(?:grades|requirements|subjects))")) {
            answer = "Pharmacy (051), 2025/26: A/L Chemistry C or higher, Biology and Physics at least S each, "
                    + "and O/L English at least S. Include a certified copy of your O/L certificate when applying. "
                    + "Meeting these grades alone does not guarantee admission.";
        } else if (q.matches("(?:pharmacy|மருந்தியல்|மருந்தியலுக்கு)(?:க்கு| க்கு| படிப்புக்கு)? (?:என்ன|எந்த) (?:தரங்கள்|பாடங்கள்|தகுதிகள்|பெறுபேறுகள்) தேவை")) {
            answer = "மருந்தியல் (051), 2025/26: உயர்தரத்தில் இரசாயனவியலில் குறைந்தது C, உயிரியல் மற்றும் பௌதிகவியலில் தலா S, சாதாரண தரத்தில் ஆங்கிலத்தில் குறைந்தது S தேவை. விண்ணப்பத்துடன் சான்றுப்படுத்தப்பட்ட சாதாரண தரச் சான்றிதழின் பிரதியை இணைக்கவும். இந்தத் தரங்கள் மட்டும் அனுமதியை உறுதி செய்யாது.";
        } else if (q.matches("(?:pharmacy|ඖෂධවේදය) (?:සඳහා|වලට) (?:අවශ්‍ය|ඕන) (?:සුදුසුකම්|ශ්‍රේණි|විෂයයන්) (?:මොනවාද|මොනවද)")) {
            answer = "ඖෂධවේදය (051), 2025/26: උසස් පෙළ රසායන විද්‍යාවට අවම C, ජීව විද්‍යාවට සහ භෞතික විද්‍යාවට අවම S බැගින් සහ සාමාන්‍ය පෙළ ඉංග්‍රීසි සඳහා අවම S අවශ්‍යයි. සාමාන්‍ය පෙළ සහතිකයේ සහතික කළ පිටපතක් අයදුම්පතට අමුණන්න. මෙම ශ්‍රේණි පමණක් ඇතුළත් වීම සහතික නොකරයි.";
        } else return null;
        return AdvisorChatResponse.builder().answer(answer + " [UGC Handbook Page 65]")
                .citedPages(List.of(65)).linkedPages(List.of(65)).citedSections(List.of("2.2.3.18 Pharmacy"))
                .structuredDataPreview(List.of()).build();
    }
}
