import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      {/* "All rights reserved" 같은 상투 문구는 뺌 (11/29 Hallmark polish 19) */}
      <p>&copy; {new Date().getFullYear()} Kyeongseok Lee</p>
    </footer>
  );
};

export default Footer;
