package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.EligibilityResultDto;
import com.pathwise.backend.entity.AlResult;

public interface EligibilityEngineService {
    EligibilityResultDto evaluateEligibility(AlResult alResult);
}
