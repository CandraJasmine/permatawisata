import { useEffect, useState, useRef, useMemo } from "react";
import {
    FaArrowLeft,
    FaBath,
    FaBed,
    FaChevronLeft,
    FaChevronRight,
    FaClock,
    FaMapMarkerAlt,
    FaUsers
} from "react-icons/fa";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useLang } from "../context/LanguageContext";
import API_BASE_URL from "../config";
import villaImageUrl, { handleVillaImageError } from "../utils/villaImageUrl";
import {
    translateRoomName,
    cleanRoomPrefix,
    formatDisplayDate,
    translateFacilities
} from "../utils/translationsHelper";
import "./css/VillaDetail.css";

function VillaDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t, isEn } = useLang();
    const sliderRef = useRef(null);

    const [villa, setVilla] = useState(null);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [checkIn, setCheckIn] = useState(null);
    const [checkOut, setCheckOut] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [showAllNearby, setShowAllNearby] = useState(false);
    const [commissionRate, setCommissionRate] = useState(10);

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/settings/commission`)
            .then(res => res.json())
            .then(data => {
                if (data.status === "success" && data.commission_rate !== undefined) {
                    setCommissionRate(Number(data.commission_rate));
                }
            })
            .catch(err => console.error("Gagal memuat komisi:", err));
    }, []);

    const getPublicPrice = (price) => {
        const base = Number(price) || 0;
        return Math.round(base * (1 + commissionRate / 100));
    };

    const currentYear = new Date().getFullYear();
    const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
    const [chosenYear, setChosenYear] = useState(currentYear);

    const monthNamesId = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const monthNamesEn = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    const monthNames = isEn ? monthNamesEn : monthNamesId;

    const weekdays = isEn
        ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        : ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

    const formatGuestCapacity = (rawVal) => {
        if (!rawVal) return `4 ${t("tamu")}`;
        const str = String(rawVal);
        if (isEn) {
            let val = str
                .replace(/orang/gi, "Guests")
                .replace(/per kamar/gi, "per room")
                .replace(/kamar/gi, "rooms");
            if (!/guests|guest/i.test(val)) {
                val = `${val} Guests`;
            }
            return val;
        }
        if (!/orang|tamu/i.test(str)) {
            return `${str} Tamu`;
        }
        return str;
    };

    const daysInMonth = new Date(chosenYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = new Date(chosenYear, currentMonth, 1).getDay();

    const calendarCells = useMemo(() => {
        const cells = [];
        for (let i = 0; i < firstDayOfMonth; i++) {
            cells.push({ key: `pad-${i}`, day: null });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({ key: `day-${d}`, day: d });
        }
        return cells;
    }, [daysInMonth, firstDayOfMonth]);

    const nearbyAttractions = [
        { name: "Maha Sky Batu Angkruk", dist: "± 3 min (1,0 km)" },
        { name: "Wisata bukit awan sikapuk", dist: "± 3 min (1,2 km)" },
        { name: "HeHa Sky View", dist: "± 10 min (4,5 km)" },
        { name: "Candi Prambanan", dist: "± 20 min (12 km)" },
        { name: "Malioboro", dist: "± 15 min (8 km)" },
        { name: "Taman Sari", dist: "± 18 min (9,5 km)" },
        { name: "Keraton Yogyakarta", dist: "± 17 min (9 km)" },
        { name: "Pantai Parangtritis", dist: "± 45 min (28 km)" },
        { name: "Tebing Breksi", dist: "± 25 min (15 km)" },
        { name: "Gua Pindul", dist: "± 60 min (40 km)" }
    ];

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/villas/${id}`)
            .then(res => {
                if (!res.ok) {
                    throw new Error("Villa tidak ditemukan di database");
                }
                return res.json();
            })
            .then(data => {
                const facilitiesList = data.facilities ? data.facilities.split(',') : [];
                const otherFacilitiesList = data.other_facilities ? data.other_facilities.split(',') : [];
                const initialRoom = data.rooms && data.rooms.length > 0 ? data.rooms[0] : null;

                const defaultImages = (initialRoom && initialRoom.images && initialRoom.images.length > 0)
                    ? initialRoom.images
                    : (data.images && data.images.length > 0 ? data.images : [data.img]);

                const mappedVilla = {
                    ...data,
                    img: villaImageUrl(data.id || id, data.img),
                    images: defaultImages,
                    facilitiesList: facilitiesList,
                    otherFacilitiesArray: otherFacilitiesList
                };

                setVilla(mappedVilla);

                if (initialRoom) {
                    setSelectedRoom(initialRoom);
                }

                try {
                    const savedHistory = localStorage.getItem("recentlyViewedVillas");
                    let history = savedHistory ? JSON.parse(savedHistory) : [];
                    history = history.filter(v => v.id !== mappedVilla.id);

                    const villaToSave = {
                        id: mappedVilla.id,
                        name: mappedVilla.name,
                        guests: mappedVilla.guests || 10,
                        price: mappedVilla.price,
                        viewedAt: new Date().getTime(),
                        img: mappedVilla.img
                    };

                    history.unshift(villaToSave);
                    if (history.length > 3) {
                        history = history.slice(0, 3);
                    }
                    localStorage.setItem("recentlyViewedVillas", JSON.stringify(history));
                } catch (e) {
                    console.error("Gagal menyimpan history:", e);
                }

                fetch(`${API_BASE_URL}/api/reviews?villa_id=${id}`)
                    .then(res => res.json())
                    .then(rData => {
                        if (rData.status === "success") {
                            setReviews(rData.data);
                        }
                    })
                    .catch(err => console.error("Error fetching reviews", err));

                setLoading(false);
            })
            .catch(err => {
                console.error("Gagal memuat data detail:", err);
                setError(err.message);
                setLoading(false);
            });
    }, [id]);

    const handleRoomSelect = (room) => {
        setSelectedRoom(room);
        if (room && room.images && room.images.length > 0) {
            setVilla(prev => ({
                ...prev,
                images: room.images
            }));
        }
    };

    const handleDateClick = (day) => {
        if (!day) return;
        const rawDate = new Date(chosenYear, currentMonth, day);

        const isoString = rawDate.getFullYear() + "-" +
            String(rawDate.getMonth() + 1).padStart(2, '0') + "-" +
            String(rawDate.getDate()).padStart(2, '0');

        const selectedFormattedDate = {
            day,
            month: currentMonth,
            year: chosenYear,
            displayString: `${day} ${monthNames[currentMonth]} ${chosenYear}`,
            rawDate: rawDate,
            isoString: isoString,
            timeValue: rawDate.getTime()
        };

        if (!checkIn || (checkIn && checkOut)) {
            setCheckIn(selectedFormattedDate);
            setCheckOut(null);
        } else if (checkIn && !checkOut) {
            if (selectedFormattedDate.timeValue > checkIn.timeValue) {
                setCheckOut(selectedFormattedDate);
            } else if (selectedFormattedDate.timeValue === checkIn.timeValue) {
                const nextDate = new Date(chosenYear, currentMonth, day + 1);
                const nextIso = nextDate.getFullYear() + "-" +
                    String(nextDate.getMonth() + 1).padStart(2, '0') + "-" +
                    String(nextDate.getDate()).padStart(2, '0');
                setCheckOut({
                    day: nextDate.getDate(),
                    month: nextDate.getMonth(),
                    year: nextDate.getFullYear(),
                    displayString: `${nextDate.getDate()} ${monthNames[nextDate.getMonth()]} ${nextDate.getFullYear()}`,
                    rawDate: nextDate,
                    isoString: nextIso,
                    timeValue: nextDate.getTime()
                });
            } else {
                setCheckIn(selectedFormattedDate);
                setCheckOut(null);
            }
        }
    };

    const handleResetDate = () => {
        setCheckIn(null);
        setCheckOut(null);
    };

    const getDayClassName = (day) => {
        if (!day) return "empty";
        const thisTime = new Date(
            chosenYear,
            currentMonth,
            day
        ).getTime();

        const today = new Date();
        const isToday = (
            day === today.getDate() &&
            currentMonth === today.getMonth() &&
            chosenYear === today.getFullYear()
        );

        let classes = [];
        if (isToday) classes.push("is-today");

        if (checkIn && thisTime === checkIn.timeValue) {
            classes.push("checkin");
        } else if (checkOut && thisTime === checkOut.timeValue) {
            classes.push("checkout");
        } else if (checkIn && checkOut && thisTime > checkIn.timeValue && thisTime < checkOut.timeValue) {
            classes.push("range");
        }

        return classes.join(" ");
    };

    const nextImage = () => {
        if (sliderRef.current) {
            sliderRef.current.scrollBy({ left: window.innerWidth * 0.5, behavior: "smooth" });
        }
    };

    const prevImage = () => {
        if (sliderRef.current) {
            sliderRef.current.scrollBy({ left: -(window.innerWidth * 0.5), behavior: "smooth" });
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: "100px 0", fontSize: "1.2rem" }}>
                {t("loading_detail")}
            </div>
        );
    }

    if (error || !villa) {
        return (
            <div style={{ textAlign: "center", padding: "100px 0", color: "#d9534f" }}>
                <h2>{error || t("villa_not_found")}</h2>
                <button
                    onClick={() => navigate(-1)}
                    style={{ marginTop: "20px", padding: "10px 20px", cursor: "pointer" }}
                >
                    {t("back")}
                </button>
            </div>
        );
    }

    const rawCurrentPrice = selectedRoom && selectedRoom.price_raw && selectedRoom.price_raw > 0
        ? selectedRoom.price_raw
        : (villa.price || 0);

    const currentPrice = getPublicPrice(rawCurrentPrice);

    const getRoomImageUrl = (room) => {
        if (!room) return villaImageUrl(id);
        if (room.images && room.images.length > 0) return room.images[0];
        if (room.img) return room.img;
        return villa.img;
    };

    return (
        <div className="villa-detail-page">
            <Navbar />

            {/* HEADER ATAS */}
            <div className="detail-header-top" style={{ padding: "35px 80px 20px 80px", maxWidth: "1200px", margin: "auto" }}>
                <button
                    onClick={() => navigate("/villas")}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        backgroundColor: "#fff",
                        border: "1px solid #ddd",
                        color: "#555",
                        cursor: "pointer",
                        fontSize: "0.85rem",
                        fontWeight: "600",
                        padding: "8px 16px",
                        borderRadius: "20px",
                        marginBottom: "20px",
                        boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
                        transition: "all 0.2s"
                    }}
                >
                    <FaArrowLeft /> {t("back_to_list")}
                </button>

                <h1 style={{ margin: "0 0 10px 0", fontSize: "2.2rem", color: "#1a1a1a" }}>{villa.name}</h1>

                <div style={{ display: "flex", alignItems: "center", gap: "15px", color: "#555", fontSize: "0.95rem" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                        <FaMapMarkerAlt style={{ color: "#0d6efd" }} /> {(selectedRoom && selectedRoom.location) ? selectedRoom.location : villa.location}
                    </span>
                </div>
            </div>

            {/* HERO BANNER SLIDER */}
            <div className="slider-wrapper" style={{ position: "relative", width: "100%", maxWidth: "1200px", margin: "0 auto", padding: "0 80px", backgroundColor: "transparent", borderBottom: "1px solid #eaeaea", boxSizing: "border-box" }}>
                <button className="slider-btn left" onClick={prevImage} style={{ zIndex: 10 }}>
                    <FaChevronLeft />
                </button>

                <div className="slider-track" ref={sliderRef}>
                    {villa.images && villa.images.map((imgUrl, index) => (
                        <img
                            key={index}
                            src={villaImageUrl(id, imgUrl)}
                            alt={`${villa.name} - Foto ${index + 1}`}
                            className="slider-item-img"
                            loading={index === 0 ? "eager" : "lazy"}
                            decoding="async"
                            onError={handleVillaImageError}
                        />
                    ))}
                </div>

                <button className="slider-btn right" onClick={nextImage} style={{ zIndex: 10 }}>
                    <FaChevronRight />
                </button>
            </div>

            <div className="detail-container">
                <div className="detail-left">
                    <div className="detail-spec">
                        <span><FaUsers /> {formatGuestCapacity(selectedRoom ? selectedRoom.max_guests : villa.guests)}</span>
                        <span><FaBed /> {selectedRoom ? selectedRoom.room_count : (villa.room_count || 1)} {t("rooms_unit")}</span>
                        <span><FaBath /> {selectedRoom ? selectedRoom.bathroom_count : (villa.baths || 1)} {t("bath")}</span>
                    </div>

                    {/* PILIHAN TIPE KAMAR */}
                    <div className="detail-card" style={{ border: "2px solid #0d6efd", borderRadius: "10px", padding: "20px" }}>
                        <h3 style={{ color: "#0d6efd", marginBottom: "5px" }}>{t("choose_room")}</h3>
                        <p style={{ color: "#777", fontSize: "0.85rem", marginBottom: "15px" }}>{t("choose_room_desc")}</p>

                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {villa.rooms && villa.rooms.length > 0 ? (
                                villa.rooms.map((room, idx) => {
                                    const isSelected = selectedRoom?.id_detail === room.id_detail;
                                    const finalRoomSrc = getRoomImageUrl(room);

                                    return (
                                        <div
                                            key={idx}
                                            onClick={() => handleRoomSelect(room)}
                                            className="room-item-row"
                                            style={{
                                                padding: "15px",
                                                border: isSelected ? "2px solid #0d6efd" : "1px solid #ddd",
                                                backgroundColor: isSelected ? "#f0f7ff" : "#fff",
                                                borderRadius: "8px",
                                                cursor: "pointer",
                                                transition: "0.2s"
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                                                <img
                                                    src={villaImageUrl(id, finalRoomSrc)}
                                                    alt={room.bed_info}
                                                    style={{ width: "70px", height: "50px", objectFit: "cover", borderRadius: "4px" }}
                                                    onError={handleVillaImageError}
                                                />
                                                <div>
                                                    <h4 style={{ margin: "0 0 5px 0", color: isSelected ? "#0d6efd" : "#333" }}>
                                                        {translateRoomName(room.bed_info, isEn)} {isSelected && ` ${t("selected_label")}`}
                                                    </h4>
                                                    {room.description && (
                                                        <p style={{ margin: "0 0 4px 0", fontSize: "0.85rem", color: "#444", fontWeight: "500" }}>
                                                            {t("description_label")}: {room.description}
                                                        </p>
                                                    )}
                                                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#666" }}>
                                                        {t("facility_label")}: {room.facilities && room.facilities.length > 60 ? `${translateFacilities(room.facilities.slice(0, 60), isEn)}...` : translateFacilities(room.facilities || "-", isEn)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div style={{ textAlign: "right" }}>
                                                <span style={{ fontWeight: "bold", color: "#2ece7a", fontSize: "1.05rem" }}>
                                                    {room.price_raw && room.price_raw > 0 ? `Rp ${getPublicPrice(room.price_raw).toLocaleString("id-ID")}` : t("contact_cs")}
                                                </span>
                                                <p style={{ margin: "2px 0 0 0", fontSize: "0.75rem", color: "#999" }}>{t("price_per_night")}</p>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <p style={{ fontSize: "0.9rem", color: "#999" }}>{t("no_rooms")}</p>
                            )}
                        </div>
                    </div>

                    {/* KAPASITAS DAN UKURAN KASUR */}
                    <div className="detail-card">
                        <h3>{t("capacity_title")}</h3>
                        <div className="capacity-grid" style={{ marginBottom: "15px", backgroundColor: "#f8f9fa", padding: "15px", borderRadius: "8px" }}>
                            <div>
                                <p style={{ fontSize: "0.85rem", color: "#666", margin: "0 0 5px 0" }}>{t("capacity_peserta")}</p>
                                <p style={{ fontWeight: "bold", margin: "0", color: "#1e293b", display: "flex", alignItems: "center", gap: "6px" }}><FaUsers style={{ color: "#0d6efd" }} /> {selectedRoom ? selectedRoom.max_guests : (villa.guests || 4)} {t("tamu")}</p>
                            </div>
                            <div>
                                <p style={{ fontSize: "0.85rem", color: "#666", margin: "0 0 5px 0" }}>{t("capacity_kamar")}</p>
                                <p style={{ fontWeight: "bold", margin: "0", color: "#1e293b" }}>{selectedRoom ? selectedRoom.room_count : (villa.room_count || 1)} {t("rooms_unit")}</p>
                            </div>
                            <div>
                                <p style={{ fontSize: "0.85rem", color: "#666", margin: "0 0 5px 0" }}>{t("capacity_bed_type")}</p>
                                <div style={{ fontWeight: "bold", margin: "0", color: "#1e293b", fontSize: "0.9rem" }}>
                                    {(() => {
                                        const bt = selectedRoom ? (selectedRoom.description || selectedRoom.room_type) : villa.bed_type;
                                        if (bt) {
                                            return (
                                                <ul style={{ margin: "0", paddingLeft: "15px", display: "flex", flexDirection: "column", gap: "2px" }}>
                                                    {bt.split(',').filter(i => i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>)}
                                                </ul>
                                            );
                                        }
                                        return "Standard";
                                    })()}
                                </div>
                            </div>
                        </div>

                        <h4 style={{ marginBottom: "10px", color: "#444" }}>{t("bed_main")}</h4>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", color: "#2c3e50", fontSize: "1.05rem", paddingLeft: "2px" }}>
                            <FaBed style={{ fontSize: "1.4rem", color: "#1e293b" }} />
                            <div style={{ fontWeight: "500", width: "100%" }}>
                                {(() => {
                                    const bt = selectedRoom ? (selectedRoom.description || selectedRoom.room_type) : villa.bed_type;
                                    if (bt) {
                                        return (
                                            <ul style={{ margin: "0", paddingLeft: "20px", display: "flex", flexDirection: "column", gap: "4px" }}>
                                                {bt.split(',').filter(i => i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>)}
                                            </ul>
                                        );
                                    }
                                    return "Queen: 160 x 200 cm";
                                })()}
                            </div>
                        </div>
                    </div>

                    {/* DETAIL KAMAR MANDI */}
                    <div className="detail-card">
                        <h3>{t("bathroom_title")}</h3>
                        <div className="bathroom-grid" style={{ backgroundColor: "#f0fdf4", padding: "15px", border: "1px solid #bbf7d0", borderRadius: "8px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                <div style={{ backgroundColor: "#dcfce7", padding: "10px", borderRadius: "50%" }}>
                                    <FaBath style={{ fontSize: "1.4rem", color: "#16a34a" }} />
                                </div>
                                <div>
                                    <p style={{ fontSize: "0.85rem", color: "#166534", margin: "0 0 2px 0" }}>{t("bathroom_count")}</p>
                                    <p style={{ fontWeight: "bold", margin: "0", fontSize: "1.1rem", color: "#14532d" }}>{selectedRoom ? selectedRoom.bathroom_count : (villa.baths || 1)}</p>
                                </div>
                            </div>
                            <div>
                                <p style={{ fontSize: "0.85rem", color: "#166534", margin: "0 0 2px 0" }}>{t("bathroom_type")}</p>
                                <div style={{ fontWeight: "bold", margin: "0", fontSize: "1rem", color: "#14532d" }}>
                                    {(() => {
                                        const bt = selectedRoom && selectedRoom.bathroom_type ? selectedRoom.bathroom_type : villa.bathroom_type;
                                        if (bt) {
                                            return (
                                                <ul style={{ margin: "0", paddingLeft: "15px", display: "flex", flexDirection: "column", gap: "2px" }}>
                                                    {bt.split(',').filter(i => i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>)}
                                                </ul>
                                            );
                                        }
                                        return "-";
                                    })()}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="detail-card">
                        <h3>{t("about_villa")}</h3>
                        <p>{(selectedRoom && selectedRoom.description) || villa.description || "-"}</p>
                    </div>

                    <div className="detail-card">
                        <h3 style={{ marginBottom: "20px" }}>{t("facilities_title")}</h3>
                        <div className="facilities-grid">
                            <div style={{ padding: "15px", backgroundColor: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                                <h4 style={{ color: "#0d6efd", margin: "0 0 10px 0", borderBottom: "1px solid #e2e8f0", paddingBottom: "8px" }}>{t("facilities")}</h4>
                                <ul style={{ margin: "0", paddingLeft: "20px", color: "#475569", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "5px" }}>
                                    {(() => {
                                        const fac = selectedRoom && selectedRoom.facilities ? selectedRoom.facilities : villa.facilities;
                                        return fac && fac.trim() !== "" ? fac.split(',').filter(i=>i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>) : <li>{t("standard_facility")}</li>;
                                    })()}
                                </ul>
                            </div>
                            
                            <div style={{ padding: "15px", backgroundColor: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                                <h4 style={{ color: "#0d6efd", margin: "0 0 10px 0", borderBottom: "1px solid #e2e8f0", paddingBottom: "8px" }}>{t("equipment")}</h4>
                                <ul style={{ margin: "0", paddingLeft: "20px", color: "#475569", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "5px" }}>
                                    {(() => {
                                        const eq = selectedRoom && selectedRoom.equipment ? selectedRoom.equipment : villa.equipment;
                                        return eq && eq.trim() !== "" ? eq.split(',').filter(i=>i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>) : <li>-</li>;
                                    })()}
                                </ul>
                            </div>
                            
                            <div style={{ padding: "15px", backgroundColor: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                                <h4 style={{ color: "#0d6efd", margin: "0 0 10px 0", borderBottom: "1px solid #e2e8f0", paddingBottom: "8px" }}>{t("amenities")}</h4>
                                <ul style={{ margin: "0", paddingLeft: "20px", color: "#475569", fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "5px" }}>
                                    {(() => {
                                        const am = selectedRoom && selectedRoom.amenities ? selectedRoom.amenities : villa.amenities;
                                        return am && am.trim() !== "" ? am.split(',').filter(i=>i.trim()).map((item, i) => <li key={i}>{item.trim()}</li>) : <li>-</li>;
                                    })()}
                                </ul>
                            </div>
                            
                            <div style={{ padding: "15px", backgroundColor: "#fff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                                <h4 style={{ color: "#0d6efd", margin: "0 0 10px 0", borderBottom: "1px solid #e2e8f0", paddingBottom: "8px" }}>{t("hours_title")}</h4>
                                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", color: "#475569", fontSize: "0.9rem", marginBottom: "10px" }}>
                                    <FaClock style={{ marginTop: "4px", color: "#f59e0b" }} />
                                    <span>
                                        {(() => {
                                            const h = selectedRoom && selectedRoom.hours && selectedRoom.hours.trim() !== "-" ? selectedRoom.hours : villa.hours;
                                            return h && h.trim() !== "-" ? h : `Check-in: ${villa.check_in_time || "14:00"}, Check-out: ${villa.check_out_time || "12:00"}`;
                                        })()}
                                    </span>
                                </div>
                                <div style={{ color: "#475569", fontSize: "0.9rem" }}>
                                    <p style={{ margin: "0 0 5px 0" }}>{t("no_smoking")}</p>
                                    <p style={{ margin: "0" }}>{t("no_pets")}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* LAYANAN TAMBAHAN (RENTAL & TRIP) */}
                    {selectedRoom && selectedRoom.addons && selectedRoom.addons.length > 0 && (
                        <div className="detail-card">
                            <h3 style={{ marginBottom: "16px" }}>{t("addon_title")}</h3>
                            <p style={{ fontSize: "0.88rem", color: "#64748b", marginBottom: "16px" }}>
                                {t("addon_desc")}
                            </p>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "12px" }}>
                                {selectedRoom.addons.map((addon, idx) => (
                                    <div key={idx} style={{
                                        padding: "14px 16px",
                                        backgroundColor: "#f0fdf4",
                                        borderRadius: "10px",
                                        border: "1px solid #bbf7d0",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "6px"
                                    }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <span style={{ fontSize: "0.72rem", backgroundColor: "#dcfce7", color: "#15803d", padding: "2px 10px", borderRadius: "99px", fontWeight: "700" }}>
                                                {addon.addon_type === "Motor" && "🏍️ "}
                                                {addon.addon_type === "Mobil" && "🚗 "}
                                                {addon.addon_type === "Trip" && "🗺️ "}
                                                {addon.addon_type === "Sepeda" && "🚲 "}
                                                {!["Motor","Mobil","Trip","Sepeda"].includes(addon.addon_type) && "📦 "}
                                                {addon.addon_type}
                                            </span>
                                        </div>
                                        <strong style={{ fontSize: "0.95rem", color: "#1e293b" }}>{addon.name}</strong>
                                        <span style={{ fontSize: "0.9rem", color: "#16a34a", fontWeight: "700" }}>
                                            Rp {Number(addon.price).toLocaleString("id-ID")}<span style={{ fontWeight: "400", fontSize: "0.8rem", color: "#64748b" }}>{t("per_day")}</span>
                                        </span>
                                        {addon.description && (
                                            <p style={{ margin: 0, fontSize: "0.8rem", color: "#64748b" }}>{addon.description}</p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="detail-card">
                        <h3>{t("nearby_attractions")}</h3>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "15px", marginTop: "15px", fontSize: "0.95rem", color: "#333" }}>
                            {(showAllNearby ? nearbyAttractions : nearbyAttractions.slice(0, 2)).map((place, idx) => (
                                <div key={idx} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                    <FaMapMarkerAlt style={{ color: "#888", fontSize: "0.85rem" }} />
                                    <span><strong>{place.name}</strong> {place.dist}</span>
                                </div>
                            ))}
                        </div>
                        <div style={{ marginTop: "12px" }}>
                            <span
                                onClick={() => setShowAllNearby(!showAllNearby)}
                                style={{ color: "#0d6efd", cursor: "pointer", fontSize: "0.9rem" }}
                            >
                                {showAllNearby ? t("hide") : t("show_more_nearby")}
                            </span>
                        </div>
                    </div>

                    <div className="detail-card">
                        <h3>{t("location_title")}</h3>
                        <div className="map">
                            <iframe
                                title="villa-location"
                                src={`https://maps.google.com/maps?q=${encodeURIComponent((selectedRoom && selectedRoom.location) ? selectedRoom.location : (villa.location || 'Yogyakarta'))}&output=embed`}
                                width="100%"
                                height="300"
                                style={{ border: 0 }}
                                loading="lazy"
                            />
                        </div>
                    </div>

                    {/* ULASAN TAMU */}
                    <div className="detail-card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                            <h3 style={{ margin: 0 }}>{t("guest_reviews")}</h3>
                            
                            <button 
                                onClick={() => navigate("/review")}
                                style={{
                                    backgroundColor: "#0d6efd",
                                    color: "#fff",
                                    border: "none",
                                    padding: "8px 14px",
                                    borderRadius: "6px",
                                    fontSize: "0.85rem",
                                    fontWeight: "600",
                                    cursor: "pointer"
                                }}
                            >
                                {t("write_review")}
                            </button>
                        </div>

                        {reviews.length > 0 ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                                {reviews.map((r) => (
                                    <div key={r.id} style={{ padding: "15px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                            <strong>{r.reviewer_name}</strong>
                                            <span style={{ color: "#f59e0b", letterSpacing: "2px" }}>{"★".repeat(r.rating)}</span>
                                        </div>
                                        {r.room_id && (
                                            <div style={{ fontSize: "0.8rem", color: "#64748b", marginBottom: "8px" }}>
                                                {t("stayed_in_room")}: {translateRoomName(villa.rooms?.find(rm => String(rm.id_detail) === String(r.room_id))?.bed_info || r.room_id, isEn)}
                                            </div>
                                        )}
                                        <p style={{ margin: "0", fontSize: "0.9rem", color: "#475569" }}>"{r.comment}"</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ color: "#64748b", fontStyle: "italic", fontSize: "0.95rem" }}>
                                {t("no_reviews_yet")}
                            </p>
                        )}
                    </div>
                </div>

                {/* BOOKING BOX KANAN */}
                <div className="booking-box">
                    <p className="start-text">{t("selected_room_price")}</p>
                    <h2>
                        Rp {Number(currentPrice).toLocaleString("id-ID")}
                        <span>{t("price_per_night")}</span>
                    </h2>

                    {selectedRoom && (
                        <p style={{ fontSize: "0.85rem", color: "#0d6efd", marginTop:"-5px", marginBottom: "15px", fontWeight: "500" }}>
                            {isEn ? "Room: " : "Kamar: "}{cleanRoomPrefix(translateRoomName(selectedRoom.bed_info, isEn))}
                        </p>
                    )}

                    <div className="calendar-box">
                        <h4>{t("choose_booking_dates")}</h4>

                        <div className="calendar-header-selects">
                            <select
                                value={currentMonth}
                                onChange={(e) => {
                                    setCurrentMonth(Number(e.target.value));
                                    setCheckIn(null);
                                    setCheckOut(null);
                                }}
                                style={{ flex: 1 }}
                            >
                                {monthNames.map((m, idx) => (
                                    <option key={idx} value={idx}>{m}</option>
                                ))}
                            </select>

                            <select
                                value={chosenYear}
                                onChange={(e) => {
                                    setChosenYear(Number(e.target.value));
                                    setCheckIn(null);
                                    setCheckOut(null);
                                }}
                            >
                                <option value={currentYear}>{currentYear}</option>
                                <option value={currentYear + 1}>{currentYear + 1}</option>
                            </select>
                        </div>

                        <div className="calendar-weekdays">
                            {weekdays.map((w, idx) => (
                                <span key={idx}>{w}</span>
                            ))}
                        </div>

                        <div className="calendar-grid">
                            {calendarCells.map((cell) => {
                                if (cell.day === null) {
                                    return <div key={cell.key} className="day empty" />;
                                }

                                return (
                                    <div
                                        key={cell.key}
                                        className={`day ${getDayClassName(cell.day)}`}
                                        onClick={() => handleDateClick(cell.day)}
                                        title={`Pilih tanggal ${cell.day} ${monthNames[currentMonth]} ${chosenYear}`}
                                    >
                                        {cell.day}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="selected-date">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                                <div>
                                    <p><strong>Check-in:</strong> {checkIn ? formatDisplayDate(checkIn, isEn) : "-"}</p>
                                    <p><strong>Check-out:</strong> {checkOut ? formatDisplayDate(checkOut, isEn) : "-"}</p>
                                </div>
                                {(checkIn || checkOut) && (
                                    <button
                                        type="button"
                                        className="reset-date-btn"
                                        onClick={handleResetDate}
                                    >
                                        {t("reset_dates")}
                                    </button>
                                )}
                            </div>
                            {checkIn && checkOut && (
                                <span className="duration-tag">
                                    {Math.max(1, Math.round((checkOut.timeValue - checkIn.timeValue) / (1000 * 60 * 60 * 24)))} {t("nights_stay")}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="booking-features">
                        <p>✔ {t("feature_no_fee")}</p>
                        <p>✔ {t("feature_free_cancel")}</p>
                        <p>✔ {t("feature_instant")}</p>
                        <p>✔ {t("feature_secure_pay")}</p>
                    </div>

                    <button
                        className="book-now"
                        disabled={!checkIn || !checkOut || !selectedRoom}
                        onClick={() => {
                            const combinedRoomName = selectedRoom
                                ? `${villa.name} - ${translateRoomName(selectedRoom.bed_info, isEn)}`
                                : villa.name;

                            const chosenRoomImage = getRoomImageUrl(selectedRoom || villa);

                            navigate("/booking", {
                                state: {
                                    villa: {
                                        ...villa,
                                        id: villa.id || id,
                                        name: combinedRoomName,
                                        price: currentPrice,
                                        img: chosenRoomImage,
                                        chosen_room_detail: selectedRoom,
                                    },
                                    room: selectedRoom,
                                    checkIn: checkIn ? formatDisplayDate(checkIn, isEn) : "",
                                    checkOut: checkOut ? formatDisplayDate(checkOut, isEn) : "",
                                    checkInRaw: checkIn?.rawDate,
                                    checkOutRaw: checkOut?.rawDate,
                                    checkInISO: checkIn?.isoString,
                                    checkOutISO: checkOut?.isoString
                                }
                            });
                        }}
                    >
                        {t("book_now")}
                    </button>
                </div>
            </div>

            {/* FOOTER */}
            <Footer />
        </div>
    );
}

export default VillaDetail;