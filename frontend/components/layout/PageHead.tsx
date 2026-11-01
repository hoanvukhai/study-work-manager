import React from 'react';
import styles from './PageHead.module.css';

/** Đầu trang thống nhất: tiêu đề (+ dòng phụ) bên trái, các điều khiển bên phải. */
export default function PageHead({ title, sub, children }: { title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className={styles.head}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {sub && <div className={styles.sub}>{sub}</div>}
      </div>
      {children && <div className={styles.tools}>{children}</div>}
    </div>
  );
}
