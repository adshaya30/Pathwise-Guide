package com.pathwise.backend.service;

import java.util.*;

/** UGC 2025/26 section 2.2.1.1 (PDF pp. 38–41). Inputs are canonical A/L subject keys. */
final class ArtsSubjects {
    private ArtsSubjects() {}
    private static final Set<String> TECH = Set.of("CIVILTECHNOLOGY","ELECTRICALELECTRONICANDINFORMATIONTECHNOLOGY",
            "AGROTECHNOLOGY","MECHANICALTECHNOLOGY","FOODTECHNOLOGY","BIORESOURCETECHNOLOGY");
    private static final Set<String> MATH = Set.of("AGRICULTURALSCIENCE","MATHEMATICS","COMBINEDMATHEMATICS");
    private static final Set<String> ACCOUNT = Set.of("ACCOUNTING","BUSINESSSTATISTICS");
    private static final Set<String> SOCIAL = Set.of("ECONOMICS","GEOGRAPHY","HISTORY","HOMEECONOMICS",
            "COMMUNICATIONANDMEDIASTUDIES","ICT","POLITICALSCIENCE","LOGICSCIENTIFICMETHOD");
    private static final Set<String> FAITH = Set.of("BUDDHISM","HINDUISM","CHRISTIANITY","ISLAM");
    private static final Set<String> CIVILIZATION = Set.of("BUDDHISTCIVILIZATION","HINDUCIVILIZATION",
            "CHRISTIANCIVILIZATION","ISLAMICCIVILIZATION","GREEKROMANCIVILIZATION");
    private static final Set<String> DANCE = Set.of("DANCESINHALA","DANCEBHARATHA");
    private static final Set<String> MUSIC = Set.of("MUSICORIENTAL","MUSICCARNATIC","MUSICWESTERN");
    private static final Set<String> DRAMA = Set.of("DRAMATHEATRESINHALA","DRAMATHEATRETAMIL","DRAMATHEATREENGLISH");
    private static final Set<String> NATIONAL = Set.of("SINHALA","TAMIL","ENGLISH");
    private static final Set<String> CLASSICAL = Set.of("ARABIC","PALI","SANSKRIT");
    private static final Set<String> FOREIGN = Set.of("CHINESE","FRENCH","GERMAN","HINDI","JAPANESE","MALAY","RUSSIAN","KOREAN");

    private static int count(Set<String> selected, Set<String> group) {
        int n = 0;
        for (String s : selected) if (group.contains(s)) n++;
        return n;
    }

    static boolean isArts(String stream) {
        return stream != null && stream.trim().matches("(?i)arts( stream)?");
    }

    static boolean valid(Set<String> s) {
        if (s.size() != 3 || count(s, TECH) > 1 || count(s,MATH) > 1 || count(s,ACCOUNT) > 1) return false;
        int social = count(s,SOCIAL) + count(s,TECH) + count(s,MATH) + count(s,ACCOUNT);
        int religion = count(s,FAITH) + count(s,CIVILIZATION);
        if (religion > 2 || (s.contains("BUDDHISM") && s.contains("BUDDHISTCIVILIZATION"))
                || (s.contains("HINDUISM") && s.contains("HINDUCIVILIZATION"))
                || (s.contains("CHRISTIANITY") && s.contains("CHRISTIANCIVILIZATION"))
                || (s.contains("ISLAM") && s.contains("ISLAMICCIVILIZATION"))) return false;
        int aesthetic = count(s,DANCE) + count(s,MUSIC) + count(s,DRAMA) + (s.contains("ART") ? 1 : 0);
        if (aesthetic > 2 || count(s,DANCE) > 1 || count(s,MUSIC) > 1 || count(s,DRAMA) > 1) return false;
        int national = count(s,NATIONAL), classical = count(s,CLASSICAL);
        int languages = national + classical + count(s,FOREIGN);
        if (social + religion + aesthetic + languages != 3) return false;
        return social > 0 || languages == 2 || national == 3 || (national == 1 && classical == 2);
    }

    static boolean sripalee(Set<String> s) {
        return valid(s) && count(s,NATIONAL) + count(s,CLASSICAL) + count(s,FOREIGN) <= 2
                && count(s,FAITH) + count(s,CIVILIZATION) <= 1
                && count(s,ACCOUNT) + (s.contains("ECONOMICS") ? 1 : 0) <= 1;
    }
}
