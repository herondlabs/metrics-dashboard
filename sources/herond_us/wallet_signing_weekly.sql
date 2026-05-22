-- Source: Wallet — Active Signing Events / Week (+ cumulative)
-- Purpose: VC Dashboard W-Signing card + chart. Tổng số lần user ký xác nhận
--          giao dịch (send / swap confirm / contract approval) mỗi tuần.
-- Origin:  Tài liệu tham khảo/Herond_Wallet_SQL_Metrics.docx — Section 01
--
-- Notes:
--   * Tuần khởi đầu Thứ Hai (WEEK(MONDAY)) theo chuẩn ISO.
--   * Organic filter: loại events có parameter key='script' (bot/automation).
--   * Cumulative tính qua window function — convenient cho biểu đồ S-curve.
--   * Output schema: week_start (DATE), signing_weekly (INT), signing_cumul (INT)

SELECT
  week_start,
  signing_weekly,
  SUM(signing_weekly) OVER (ORDER BY week_start) AS signing_cumul
FROM (
  SELECT
    DATE_TRUNC(DATE(event_timestamp), WEEK(MONDAY)) AS week_start,
    COUNT(*) AS signing_weekly
  FROM `herond-browser-prod.analytics.events`
  WHERE DATE(event_timestamp) >= '2025-11-01'
    AND DATE(event_timestamp) < CURRENT_DATE()
    AND event_name IN (
      'click_send_confirm_button',
      'click_swap_confirm_button',
      'view_approve_review_screen',
      'status_approve_tnx'
    )
    AND NOT EXISTS (
      SELECT 1 FROM UNNEST(parameters) WHERE key = 'script'
    )
  GROUP BY 1
)
ORDER BY 1
