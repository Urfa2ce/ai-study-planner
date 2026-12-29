## Day 2 작업 요약 (`ai-study-planner`)
- **백엔드**: Spring Boot 4.2.1(Java 21, Gradle 9.9.4), `application.yml`(DB/JPA/Actuator `health`/Gemini), `GET /api/hello`
- **인프라**: `docker-compose.yml`(MariaDB 11.8, `utf8mb4`, `Asia/Seoul`, `db-data`, `healthcheck`), `.env`/`.env.example`
- **프론트엔드**: Vite `/api` → `:8080` 프록시, `App.tsx` 연동(성공/실패 처리), 초기 커밋 `4e819c1`
- **D-Day 카운터**: 추가·삭제·인라인 수정·초기화·자동 정렬·`localStorage`·긴급도 테마·반응형 다크 모드
- **버그 수정**: 23:59 `D-1` 검증, 자정 자동 갱신, `Date.UTC` 계산, `isValidDateString` 날짜 검증 강화
- **문서·설정**: 신입생용 `d2-ai-study-planner-코드설명.pdf`(10쪽) 생성, 루트 `.gitignore` 보안 규칙 정비
- **커밋**: `4e819c1` → `fde0519` (`main`)
