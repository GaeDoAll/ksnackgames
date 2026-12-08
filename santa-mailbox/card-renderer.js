/**
 * 순수 HTML5 Canvas 2D 기반 9:16 인스타 스토리용 고해상도 카드 렌더러
 * - 외부 라이브러리(html2canvas) 의존성 없이 폰트/CORS 깨짐 없는 선명한 PNG 생성
 * - 1) 2027 크리스마스 행운 부적 + 비밀 추신(옵션) 카드
 * - 2) 2026 내 연말 이미지 영수증/트리 클라우드 카드
 */
(function (global) {
  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const chars = Array.from(text || '');
    const lines = [];
    let current = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        lines.push(current);
        current = '';
        continue;
      }
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function renderFortuneCardDataUrl({
    fortuneIcon,
    fortuneKeywords,
    fortuneDesc,
    selectedCourseLabel,
    senderName,
    receiverName,
    hiddenMessage,
    includePs,
  }) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 배경 그라데이션 (딥 파인 크리스마스 나이트)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#163527');
    bgGrad.addColorStop(0.55, '#0F251B');
    bgGrad.addColorStop(1, '#1B1724');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 눈송이 장식
    ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197) % W);
      const sy = ((i * 313) % H);
      const sr = (i % 4) + 2;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 골드 이중 프레임
    ctx.strokeStyle = 'rgba(228, 190, 120, 0.55)';
    ctx.lineWidth = 4;
    drawRoundRect(ctx, 56, 64, W - 112, H - 128, 42);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(228, 190, 120, 0.25)';
    ctx.lineWidth = 2;
    drawRoundRect(ctx, 76, 84, W - 152, H - 168, 32);
    ctx.stroke();

    // 상단 태그
    ctx.fillStyle = '#E8C587';
    ctx.font = '700 28px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦  2027 CHRISTMAS LUCKY CHARM  ✦', W / 2, 195);

    // 아이콘 원형 배지
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.arc(W / 2, 340, 105, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '112px sans-serif';
    ctx.fillText(fortuneIcon || '🔮', W / 2, 378);

    // 제목
    ctx.fillStyle = '#FFF8EB';
    ctx.font = '700 58px "Gowun Batang", serif';
    ctx.fillText('2027 크리스마스 행운 부적', W / 2, 530);

    // 키워드
    ctx.fillStyle = '#F4C97A';
    ctx.font = '800 40px Pretendard, sans-serif';
    ctx.fillText(fortuneKeywords, W / 2, 620);

    // 본문 설명
    ctx.fillStyle = 'rgba(250, 243, 227, 0.92)';
    ctx.font = '500 34px Pretendard, sans-serif';
    const descLines = wrapLines(ctx, fortuneDesc, 760);
    let cy = 710;
    descLines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += 54;
    });

    // 코스 배지
    if (selectedCourseLabel) {
      const badgeW = 680;
      const badgeH = 74;
      const bx = (W - badgeW) / 2;
      const by = cy + 28;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      drawRoundRect(ctx, bx, by, badgeW, badgeH, 37);
      ctx.fill();

      ctx.fillStyle = '#F5E6C8';
      ctx.font = '700 28px Pretendard, sans-serif';
      ctx.fillText(`🎄 추천 연말 코스 · ${selectedCourseLabel}`, W / 2, by + 47);
      cy = by + badgeH + 30;
    }

    // 하단 반전: 비밀 추신 박스
    if (includePs && hiddenMessage) {
      const boxX = 110;
      const boxY = Math.max(cy + 45, 1070);
      const boxW = W - 220;
      const boxH = 460;

      ctx.fillStyle = '#FFF9F8';
      drawRoundRect(ctx, boxX, boxY, boxW, boxH, 32);
      ctx.fill();

      ctx.save();
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = '#C83E3B';
      ctx.lineWidth = 4;
      drawRoundRect(ctx, boxX, boxY, boxW, boxH, 32);
      ctx.stroke();
      ctx.restore();

      // P.S. 헤더
      ctx.fillStyle = '#C83E3B';
      ctx.font = '800 28px Pretendard, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('💌 산타의 비밀 추신 (P.S.)', boxX + 46, boxY + 70);

      if (receiverName) {
        ctx.fillStyle = '#1B4332';
        ctx.font = '700 26px Pretendard, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`To. ${receiverName}`, boxX + boxW - 46, boxY + 70);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#231F20';
      ctx.font = '800 32px Pretendard, sans-serif';
      ctx.fillText(`From. ${senderName}님의 비밀 추신`, boxX + 46, boxY + 130);

      // 메시지
      ctx.fillStyle = '#231F20';
      ctx.font = '700 38px "Gowun Batang", serif';
      const msgLines = wrapLines(ctx, `"${hiddenMessage}"`, boxW - 92);
      let my = boxY + 215;
      msgLines.forEach((line) => {
        ctx.fillText(line, boxX + 46, my);
        my += 58;
      });
    }

    // 워터마크
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(232, 197, 135, 0.72)';
    ctx.font = '700 26px Pretendard, sans-serif';
    ctx.fillText('산타의 비밀 우체통 · ksnackgames.com/santa-mailbox', W / 2, H - 125);

    return canvas.toDataURL('image/png');
  }

  function renderReceiptCardDataUrl({ senderName, keywordCounts, notes }) {
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 따뜻한 크래프트/크리스마스 배경
    ctx.fillStyle = '#1B4332';
    ctx.fillRect(0, 0, W, H);

    // 영수증 용지
    const rx = 95;
    const ry = 110;
    const rw = W - 190;
    const rh = H - 240;
    ctx.fillStyle = '#FFFDF9';
    drawRoundRect(ctx, rx, ry, rw, rh, 24);
    ctx.fill();

    // 상단 레드 스트라이프
    ctx.fillStyle = '#C83E3B';
    drawRoundRect(ctx, rx, ry, rw, 28, 12);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#1B4332';
    ctx.font = '800 28px Pretendard, sans-serif';
    ctx.fillText('SANTA SECRET MAILBOX · 2026', W / 2, ry + 100);

    ctx.fillStyle = '#231F20';
    ctx.font = '800 56px Pretendard, sans-serif';
    ctx.fillText(`${senderName}의 연말 영수증`, W / 2, ry + 185);

    ctx.fillStyle = '#6B625B';
    ctx.font = '600 28px Pretendard, sans-serif';
    ctx.fillText('지인들이 뽑아준 나의 2026 이미지 결산', W / 2, ry + 240);

    // 점선 구분선
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = '#D5CBBF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx + 50, ry + 290);
    ctx.lineTo(rx + rw - 50, ry + 290);
    ctx.stroke();
    ctx.restore();

    // 키워드 랭킹 리스트
    const sorted = Object.entries(keywordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    let y = ry + 370;
    sorted.forEach(([kw, cnt], idx) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = idx === 0 ? '#C83E3B' : '#231F20';
      ctx.font = idx === 0 ? '800 38px Pretendard, sans-serif' : '700 34px Pretendard, sans-serif';
      ctx.fillText(`${idx + 1}. ${kw}`, rx + 64, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1B4332';
      ctx.font = '800 34px Pretendard, sans-serif';
      ctx.fillText(`${cnt}표`, rx + rw - 64, y);

      // 바 그래프
      const barW = rw - 128;
      ctx.fillStyle = '#EFE7DA';
      drawRoundRect(ctx, rx + 64, y + 18, barW, 14, 7);
      ctx.fill();

      const maxCnt = sorted[0][1] || 1;
      ctx.fillStyle = idx === 0 ? '#C83E3B' : '#1B4332';
      drawRoundRect(ctx, rx + 64, y + 18, Math.max(40, (cnt / maxCnt) * barW), 14, 7);
      ctx.fill();

      y += 105;
    });

    // 익명 한마디 섹션
    ctx.save();
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = '#D5CBBF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx + 50, y + 20);
    ctx.lineTo(rx + rw - 50, y + 20);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#C83E3B';
    ctx.font = '800 30px Pretendard, sans-serif';
    ctx.fillText('💌 도착한 익명 한마디', rx + 64, y + 86);

    let ny = y + 148;
    const displayNotes = (notes || []).slice(0, 3);
    displayNotes.forEach((n) => {
      ctx.fillStyle = '#FAF6F0';
      drawRoundRect(ctx, rx + 60, ny - 42, rw - 120, 96, 16);
      ctx.fill();

      ctx.fillStyle = '#231F20';
      ctx.font = '600 28px Pretendard, sans-serif';
      const trimmed = n.note.length > 28 ? n.note.slice(0, 28) + '...' : n.note;
      ctx.fillText(`"${trimmed}"`, rx + 84, ny + 18);
      ny += 116;
    });

    // 하단 워터마크
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6B625B';
    ctx.font = '700 26px Pretendard, sans-serif';
    ctx.fillText('나도 연말 우체통 만들기 👉 ksnackgames.com/santa-mailbox', W / 2, ry + rh - 54);

    return canvas.toDataURL('image/png');
  }

  global.SantaCardRenderer = {
    renderFortuneCardDataUrl,
    renderReceiptCardDataUrl,
  };
})(window);
