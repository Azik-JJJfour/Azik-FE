import { TopBar } from '../components/ui';

/**
 * 개인정보 처리방침 (푸터에서 들어온다). 법적 문서라 한국어 원문만 둔다.
 * 실제로 처리하는 정보(Azik-BE schema.sql, lib/analytics.ts)에 맞춰 적었다. [확인 필요]는 팀이 정해 채운다
 */
export default function PrivacyPage() {
  return (
    <div className="screen">
      <TopBar title="개인정보 처리방침" backTo="/more" />
      <div className="screen__body privacy">
        <p className="privacy__lead">
          JBOB(이하 '서비스')은 이름·학번·연락처처럼 이용자를 알아볼 수 있는 정보를 받지 않습니다. 다만 서비스를 운영하면서 아래 정보가 처리되며, 그 내용을
          「개인정보 보호법」 제30조에 따라 알립니다.
        </p>

        <h2>1. 처리하는 정보와 목적</h2>
        <table>
          <thead>
            <tr>
              <th>정보</th>
              <th>목적</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>브라우저마다 만드는 임의 번호, 날짜별 채팅 질문 횟수</td>
              <td>JBOB 채팅의 하루 질문 횟수 제한</td>
            </tr>
            <tr>
              <td>채팅 질문 내용</td>
              <td>답변 생성 (AI 서비스로 보내며, 서버에는 질문 내용을 저장하지 않고 질문 시각만 남깁니다)</td>
            </tr>
            <tr>
              <td>건의·오류 신고·메뉴 평가 글, 식당·끼니, 작성 시각</td>
              <td>식당 전달, 서비스 개선 (이름 없이 받습니다. 글에 개인정보를 적지 말아 주세요)</td>
            </tr>
            <tr>
              <td>방문한 화면, 버튼·링크 클릭, 쿠키 (Google Analytics)</td>
              <td>방문 통계 (질문 내용 등은 보내지 않습니다)</td>
            </tr>
            <tr>
              <td>접속 IP 주소, 브라우저 정보</td>
              <td>화면 제공, 자동 요청(봇) 확인</td>
            </tr>
          </tbody>
        </table>

        <h2>2. 보관 기간과 파기</h2>
        <ul>
          <li>채팅 횟수 기록·질문 시각: [확인 필요: 예) 30일] 뒤 삭제합니다.</li>
          <li>건의·평가 글: 서비스를 운영하는 동안 보관하고, 운영을 마치면 지체 없이 삭제합니다.</li>
          <li>방문 통계: Google Analytics 보관 설정 [확인 필요: 예) 2개월]에 따릅니다.</li>
        </ul>

        <h2>3. 처리를 맡기는 곳 (국외 이전 포함)</h2>
        <p>서비스는 아래 회사의 서비스를 이용하며, 그 과정에서 정보가 해당 회사(대부분 미국)로 전송될 수 있습니다.</p>
        <table>
          <thead>
            <tr>
              <th>회사</th>
              <th>맡기는 일</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Anthropic (미국)</td>
              <td>채팅 답변·메뉴 번역 생성 (Claude)</td>
            </tr>
            <tr>
              <td>Google (미국)</td>
              <td>채팅 답변·번역 생성 (Gemini), 방문 통계 (Google Analytics), 의견 기록 (Google 스프레드시트)</td>
            </tr>
            <tr>
              <td>Cloudflare (미국)</td>
              <td>자동 요청(봇) 확인 (Turnstile)</td>
            </tr>
            <tr>
              <td>Vercel (미국)</td>
              <td>웹 화면 호스팅</td>
            </tr>
            <tr>
              <td>Amazon Web Services</td>
              <td>서버·사진 저장</td>
            </tr>
            <tr>
              <td>Discord (미국)</td>
              <td>운영팀 의견 알림</td>
            </tr>
          </tbody>
        </table>

        <h2>4. 이용자의 권리</h2>
        <ul>
          <li>처리되는 정보의 열람·정정·삭제·처리 정지를 아래 문의처로 요청할 수 있습니다.</li>
          <li>브라우저의 사이트 데이터를 지우면 임의 번호와 이 기기에 남은 대화가 지워집니다.</li>
          <li>브라우저에서 쿠키를 막으면 방문 통계에 포함되지 않습니다.</li>
        </ul>

        <h2>5. 안전하게 지키기 위한 조치</h2>
        <ul>
          <li>모든 통신은 암호화(HTTPS)합니다.</li>
          <li>관리 화면과 데이터베이스는 운영팀만 접근할 수 있습니다.</li>
        </ul>

        <h2>6. 개인정보 보호책임자·문의</h2>
        <ul>
          <li>Team Azik, [확인 필요: 담당자 이름]</li>
          <li>이메일: [확인 필요: 문의 이메일]</li>
        </ul>

        <h2>7. 시행일</h2>
        <p>이 방침은 2026년 12월 [확인 필요: 일]부터 적용합니다. 바뀌면 이 화면에서 알립니다.</p>
      </div>
    </div>
  );
}
