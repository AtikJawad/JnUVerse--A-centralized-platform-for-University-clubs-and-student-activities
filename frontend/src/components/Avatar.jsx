import PropTypes from "prop-types";
import { avatarUrl, initials } from "../utils/avatars";

/** A student's chosen cartoon picture, or their initials in a circle when none is chosen. */
export default function Avatar({ avatar, name, className = "w-9 h-9", textClass = "text-xs" }) {
  const url = avatarUrl(avatar);
  if (url) {
    return <img src={url} alt="" className={`${className} rounded-full object-cover shrink-0`} />;
  }
  return (
    <span
      className={`${className} ${textClass} rounded-full bg-primary text-white font-bold flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

Avatar.propTypes = {
  avatar: PropTypes.string,
  name: PropTypes.string,
  className: PropTypes.string,
  textClass: PropTypes.string,
};
