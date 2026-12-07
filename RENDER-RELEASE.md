# FORTUNE 27.0.0-dev.117 · 매장 키오스크 현장 체험 후보

이 버전은 직원용 무결제 체험을 제공합니다. 실제 카드 결제 기능을 신규 연결하지 않습니다.
손금 판독과 상담은 dev.116을 유지합니다. 현재의 Render 운영 서비스와 기존 V25 배포 및 DB는 그대로 둡니다.

## 운영 후보 폴더 만들기

1. ZIP 전체를 다운로드 폴더의 새 폴더에 풉니다.
2. Windows에서 FORTUNE-PREPARE-RENDER.cmd를 실행합니다.
   기본 미디어 원본 C:\Projects\ai-fortune-production, 새 후보 C:\Projects\ai-fortune-render-release입니다.
   다른 경로는 두 개의 인수로 지정할 수 있습니다. 원본이 없거나 필수 미디어가 없으면 변경 없이 중단합니다.
3. 새 폴더에서 npm ci, npm run build를 실행합니다. MediaPipe WASM은 고정된 npm 패키지에서 복사합니다.
4. Git에 올리기 전에 파일과 접근 권한을 확인합니다. 소스나 라이선스가 제한된 미디어는 공개 저장소에 넣지 않습니다.
   환경 변수나 DB 오리지널, 결제·상담 데이터, 녹화, node_modules 및 dist는 커밋하지 않습니다.

## 기존 서비스와 분리한 Render 점검

- 승인된 Git 저장소에 후보를 한 번의 커밋으로 올리고, 확인용 Render Web Service 또는 승인된 테스트용 서비스에 연결합니다.
- 같은 기존 서비스 main에 올리면 자동 배포가 연결될 수 있습니다. 검증 전에는 main에 직접 덮어쓰지 않습니다.
- 기존 서비스와 분리해서 확인한다면 Render 서비스 또는 DB 추가로 비용이 생기는 옵션은 별도로 확인합니다.
- 빌드 npm ci && npm run build, 시작 npm start, 헬스 체크 /api/health.
- 브라우저 HTTPS 접속 /field-check에서 직원용 키를 입력합니다.

## Render 환경 변수

- FORTUNE_RENDER_FIELD_KEY. 암호 관리자 등으로 만든 32자 이상 128자 이하 영문·숫자·_·- 무작위 키. Render 환경 변수에만 넣습니다.
- 기본 접속 주소는 Render가 제공하는 RENDER_EXTERNAL_URL입니다. 승인된 단일 HTTPS 커스텀 주소를 쓸 때만 FORTUNE_RENDER_FIELD_ORIGIN을 그 주소로 설정합니다.
- 샘플 화면과 카메라 동작만 확인한다면 분석용 설정을 추가하지 않습니다.
- 실제 사진 판독이 필요하면 해당 서비스의 DATABASE_URL, OPENAI_API_KEY 및 기존 검증과 동일한 사진 모델·원가 설정을 구성합니다.
  FORTUNE_VISION_MODEL=gpt-5.2, FORTUNE_VERIFIED_VISION_IMAGE_TOKENS=1081, FORTUNE_VISION_RATE_USD=1.75,14,0.175.
  FORTUNE_RENDER_FIELD_DAILY_USD에는 승인한 하루 총 AI 비용 한도를 정합니다. 이 값이 없으면 실제 요청을 보내지 않습니다.
  선택적으로 FORTUNE_RENDER_FIELD_ORDER_USD를 사용합니다. 미설정 시 요청당 내부 상한은 1.50 USD입니다.
- FORTUNE_PALM_WRITER=1일 때만 손금의 추가 Astra 보강을 요청합니다. 이 호출도 같은 한도 안에서 처리합니다.
- FORTUNE_ENABLE_MOCK_PAYMENTS를 Render에 켜지 않습니다. 기존 결제 설정은 조정하지 않습니다.
- 공개 QR은 30분 임시 열람입니다. 사진이나 주름 좌표는 담지 않습니다. 서비스 재시작 시 임시 결과는 사라집니다.
- 관상/손금에 실제 사진 분석을 설정할 수 있습니다. 사주·타로·커플·프리미엄·연간은 샘플 상담과 출력만 점검합니다.
- 현장 확인 순서는 전체화면, 터치, USB 카메라, 스피커, 휴대폰 QR, PDF입니다. 본 파일을 전달받은 시점에는 실제 장비 확인 전입니다.
