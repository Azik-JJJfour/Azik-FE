import { useState } from 'react';
import { Segmented, TopBar } from '../components/ui';
import { isIos, isStandalone, markA2hsDone, openLoginForA2hs } from './a2hs';
import { ownerHome, useOwner } from './context';
import { loadSession } from './session';

type Phone = 'ios' | 'android';

/**
 * 식당 휴대폰마다 홈 화면에 추가하는 순서. 제목은 누르는 것, 설명은 어디 있는지.
 * 아이폰은 홈 화면 앱이 Safari와 로그인 정보를 따로 둬서, 로그인한 화면이 아니라 PIN 화면(로그인 링크)에서 추가해야 한다
 */
function steps(phone: Phone, cafeteria: string): { title: string; desc?: string }[] {
  const icon = `홈 화면에 JBOB ${cafeteria} 아이콘이 생겨요`;
  if (phone === 'ios')
    return [
      { title: 'Safari에서 PIN 화면 열기', desc: '아래 PIN 화면 열기를 눌러 주세요. 아이폰은 PIN 화면에서 추가해야 아이콘으로 바로 열려요' },
      { title: '공유 버튼 누르기', desc: '화면 아래(아이패드는 위)에 있는, 네모에서 화살표가 위로 나온 버튼이에요' },
      { title: '홈 화면에 추가 누르기', desc: '목록을 조금 내리면 있어요' },
      { title: '오른쪽 위 추가 누르기', desc: icon },
      { title: '홈 화면 아이콘으로 열고 PIN 넣기', desc: '처음 한 번만 넣으면 다음부터는 바로 열려요' },
    ];
  return [
    { title: 'Chrome에서 지금 이 식당 화면 열기', desc: '로그인한 지금 화면에서 하면 돼요' },
    { title: '오른쪽 위 ⋮ 메뉴 누르기' },
    { title: '홈 화면에 추가 또는 앱 설치 누르기', desc: '휴대폰에 따라 이름이 달라요' },
    { title: '설치 또는 추가 누르기', desc: icon },
  ];
}

/** 더보기 > 홈 화면에 추가하는 방법 (식당용). 아이폰·안드로이드를 골라 순서를 본다. 지금 쓰는 휴대폰을 먼저 골라 둔다 */
export default function OwnerInstallPage() {
  const { cafeteria } = useOwner();
  const [phone, setPhone] = useState<Phone>(() => (isIos() ? 'ios' : 'android'));
  const slug = loadSession()?.slug;
  const installed = isStandalone();
  return (
    <div className="screen">
      <TopBar title="홈 화면에 추가하기" backTo={ownerHome(cafeteria)} />
      <div className="screen__body guide">
        <section>
          <p className="guide__lead">홈 화면에 추가하면 앱처럼 아이콘을 눌러 바로 열 수 있어요</p>
          {installed && <p className="guide__plan">지금 홈 화면에 추가한 JBOB으로 보고 있어요</p>}
          {phone === 'ios' && <p className="guide__plan">예전에 추가한 아이콘이 학생 화면이나 '식당 전용 링크로 들어와 주세요'로 열리면, 아이콘을 길게 눌러 지우고 다시 추가해 주세요</p>}
        </section>
        <section>
          <Segmented
            label="휴대폰"
            value={phone}
            onChange={setPhone}
            options={[
              { value: 'ios', label: '아이폰' },
              { value: 'android', label: '안드로이드' },
            ]}
          />
          <ol className="guide-steps">
            {steps(phone, cafeteria.name).map((s, i) => (
              <li key={s.title} className="guide-step">
                <span className="step__num">{i + 1}</span>
                <div className="guide-step__body">
                  {s.title}
                  {s.desc && <p>{s.desc}</p>}
                  {phone === 'ios' && i === 0 && !installed && (
                    // 로그인 링크를 모르면(예전에 로그인한 폰) 팀이 보낸 링크로 안내한다
                    slug ? (
                      <button
                        type="button"
                        className="guide-step__link"
                        onClick={() => {
                          markA2hsDone();
                          openLoginForA2hs(slug);
                        }}
                      >
                        PIN 화면 열기
                      </button>
                    ) : (
                      <p>JBOB 팀이 보내드린 식당 링크를 Safari에서 열어 주세요</p>
                    )
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
