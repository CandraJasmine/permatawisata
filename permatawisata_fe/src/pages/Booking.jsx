import { useCallback, useEffect, useMemo, useState } from "react";
import {
    FaArrowLeft,
    FaArrowRight,
    FaCalendarAlt,
    FaCheckCircle,
    FaMapMarkerAlt,
    FaMinus,
    FaPlus,
    FaUsers
} from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useLang } from "../context/LanguageContext";
import API_BASE_URL from "../config";
import villaImageUrl, { handleVillaImageError } from "../utils/villaImageUrl";
import { translateRoomName } from "../utils/translationsHelper";
import "./css/Booking.css";

function Booking() {
    const location = useLocation();
    const navigate = useNavigate();
    const { t, isEn } = useLang();

    const passedData = location.state || {};
    const passedVilla = passedData.villa || null;

    const passedRoom =
        passedData.room ||
        passedData.selectedRoom ||
        passedVilla?.chosen_room_detail ||
        null;

    const [step, setStep] = useState(passedVilla ? 2 : 1);
    const [villas, setVillas] = useState([]);
    const [selectedVilla, setSelectedVilla] = useState(passedVilla);
    const [guests, setGuests] = useState(2);
    const [checkIn, setCheckIn] = useState(passedData.checkInISO || "");
    const [checkOut, setCheckOut] = useState(passedData.checkOutISO || "");
    const [units, setUnits] = useState([]);
    const [selectedUnit, setSelectedUnit] = useState(passedRoom);

    const [loadingVillas, setLoadingVillas] = useState(false);
    const [loadingUnits, setLoadingUnits] = useState(false);
    const [loadingBooking, setLoadingBooking] = useState(false);
    const [error, setError] = useState("");

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [selectedAddons, setSelectedAddons] = useState({});
    const [commissionRate, setCommissionRate] = useState(10);

    useEffect(() => {
        window.scrollTo(0, 0);
        fetch(`${API_BASE_URL}/api/settings/commission`)
            .then(res => res.json())
            .then(data => {
                if (data.status === "success" && data.commission_rate !== undefined) {
                    setCommissionRate(Number(data.commission_rate));
                }
            })
            .catch(err => console.error("Gagal memuat komisi:", err));
    }, [step]);

    const getPublicPrice = useCallback((price) => {
        const base = Number(price) || 0;
        return Math.round(base * (1 + commissionRate / 100));
    }, [commissionRate]);

    useEffect(() => {
        if (passedVilla) return;

        const loadVillas = async () => {
            try {
                setLoadingVillas(true);
                setError("");
                const response = await fetch(`${API_BASE_URL}/api/villas`);
                if (!response.ok) throw new Error("Gagal mengambil daftar villa.");
                const data = await response.json();
                const villaData = Array.isArray(data) ? data : data.data || [];
                setVillas(villaData);
            } catch (err) {
                console.error("Load villas error:", err);
                setError(err.message || "Gagal mengambil daftar villa.");
            } finally {
                setLoadingVillas(false);
            }
        };

        loadVillas();
    }, [passedVilla]);

    useEffect(() => {
        setSelectedUnit(null);
        setUnits([]);
        setSelectedAddons({});
    }, [selectedVilla?.id]);

    const loadUnits = useCallback(async () => {
        if (!selectedVilla?.id || !checkIn || !checkOut) return;

        try {
            setLoadingUnits(true);
            setError("");

            const params = new URLSearchParams({
                villa_id: String(selectedVilla.id),
                check_in: checkIn,
                check_out: checkOut,
                guests: String(guests)
            });

            const response = await fetch(
                `${API_BASE_URL}/api/bookings/available-units?${params.toString()}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Gagal mengecek ketersediaan unit.");
            }

            const unitData = Array.isArray(data.data) ? data.data : [];
            setUnits(unitData);

            if (selectedUnit) {
                const targetId = String(selectedUnit.id_detail || selectedUnit.id || "");
                const matched = unitData.find(
                    (unit) => String(unit.id_detail) === targetId && unit.is_available
                );
                if (matched) {
                    setSelectedUnit(matched);
                } else {
                    const firstAvail = unitData.find((u) => u.is_available);
                    setSelectedUnit(firstAvail || null);
                }
            } else {
                const firstAvail = unitData.find((u) => u.is_available);
                if (firstAvail) {
                    setSelectedUnit(firstAvail);
                }
            }
        } catch (err) {
            console.error("Load units error:", err);
            setError(err.message || "Gagal mengecek unit.");
            setUnits([]);
        } finally {
            setLoadingUnits(false);
        }
    }, [selectedVilla?.id, checkIn, checkOut, guests, selectedUnit]);

    const sortedUnits = useMemo(() => {
        return [...units].sort((a, b) => {
            if (a.is_available && !b.is_available) return -1;
            if (!a.is_available && b.is_available) return 1;
            return 0;
        });
    }, [units]);

    const nights = useMemo(() => {
        if (!checkIn || !checkOut) return 0;
        const start = new Date(`${checkIn}T00:00:00`);
        const end = new Date(`${checkOut}T00:00:00`);
        const difference = end.getTime() - start.getTime();
        return Math.max(0, Math.ceil(difference / (1000 * 60 * 60 * 24)));
    }, [checkIn, checkOut]);

    const getUnitPrice = useCallback((unit) => {
        if (!unit) return 0;
        const raw = unit.price ?? unit.price_raw ?? unit.harga ?? unit.room_price;
        const parsed = Number(raw);
        if (!isNaN(parsed) && parsed > 0) {
            return parsed;
        }
        return getPublicPrice(selectedVilla?.price);
    }, [selectedVilla?.price, getPublicPrice]);

    const addonsTotalPerNight = useMemo(() => {
        if (!selectedUnit?.addons) return 0;
        return selectedUnit.addons.reduce((total, addon) => {
            if (selectedAddons[addon.id]) {
                return total + (Number(addon.price) || 0);
            }
            return total;
        }, 0);
    }, [selectedUnit, selectedAddons]);

    const pricePerNight = useMemo(() => {
        if (selectedUnit) {
            return getUnitPrice(selectedUnit);
        }
        return getPublicPrice(selectedVilla?.price);
    }, [selectedUnit, selectedVilla?.price, getUnitPrice, getPublicPrice]);

    const roomTotal = nights * pricePerNight;
    const addonsTotal = nights * addonsTotalPerNight;
    const totalPrice = roomTotal + addonsTotal;

    const handleSelectVilla = (villa) => {
        setSelectedVilla(villa);
        setSelectedUnit(null);
        setCheckIn("");
        setCheckOut("");
        setUnits([]);
        setError("");
        setStep(2);
    };

    const increaseGuests = () => {
        const villaMax = Number(selectedVilla?.guests) || 50;
        if (guests < villaMax) setGuests((current) => current + 1);
    };

    const decreaseGuests = () => {
        if (guests > 1) setGuests((current) => current - 1);
    };

    const handleDateChange = (type, value) => {
        setError("");
        setSelectedUnit(null);
        setUnits([]);

        if (type === "checkIn") {
            setCheckIn(value);
            if (checkOut && value >= checkOut) {
                setCheckOut("");
            }
        } else {
            setCheckOut(value);
        }
    };

    const handleContinueToUnits = async () => {
        setError("");
        if (!selectedVilla) {
            setError("Silakan pilih villa terlebih dahulu.");
            setStep(1);
            return;
        }
        if (!guests || guests < 1) {
            setError("Jumlah tamu minimal 1 orang.");
            return;
        }
        if (!checkIn || !checkOut) {
            setError("Silakan pilih tanggal check-in dan check-out.");
            return;
        }
        const start = new Date(`${checkIn}T00:00:00`);
        const end = new Date(`${checkOut}T00:00:00`);
        if (end <= start) {
            setError("Tanggal check-out harus setelah check-in.");
            return;
        }
        await loadUnits();
        setStep(3);
    };

    const handleSelectUnit = (unit) => {
        if (!unit.is_available) return;
        setSelectedUnit(unit);
        setSelectedAddons({});
        setError("");
    };

    const handleContinueToCustomer = () => {
        if (!selectedUnit) {
            setError("Silakan pilih unit yang masih tersedia.");
            return;
        }
        if (!selectedUnit.is_available) {
            setError("Unit tersebut sudah tidak tersedia.");
            return;
        }
        setError("");
        setStep(4);
    };

    const toggleAddon = (addonId) => {
        setSelectedAddons((current) => ({
            ...current,
            [addonId]: !current[addonId]
        }));
    };

    const validateCustomer = () => {
        if (!fullName.trim()) { setError("Nama lengkap wajib diisi."); return false; }
        if (!email.trim()) { setError("Email wajib diisi."); return false; }
        if (!whatsapp.trim()) { setError("Nomor WhatsApp wajib diisi."); return false; }
        return true;
    };

    const handlePayment = async () => {
        if (loadingBooking) return;
        setError("");

        if (!selectedVilla) { setError("Villa belum dipilih."); setStep(1); return; }
        if (!selectedUnit) { setError("Unit belum dipilih."); setStep(3); return; }
        if (!selectedUnit.is_available) {
            setError("Unit sudah tidak tersedia. Silakan pilih unit lain.");
            await loadUnits();
            setStep(3);
            return;
        }
        if (!checkIn || !checkOut) { setError("Tanggal booking belum lengkap."); setStep(2); return; }
        if (!validateCustomer()) return;
        if (nights <= 0) { setError("Durasi menginap tidak valid."); return; }
        if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
            setError("Harga booking belum tersedia. Silakan hubungi pengelola villa.");
            return;
        }

        try {
            setLoadingBooking(true);

            const activeAddons = (selectedUnit.addons || [])
                .filter((addon) => selectedAddons[addon.id])
                .map((addon) => ({
                    id: addon.id,
                    name: addon.name,
                    price: Number(addon.price) || 0,
                    addon_type: addon.addon_type || ""
                }));

            const villaImage = villaImageUrl(
                selectedVilla.id,
                selectedUnit.image_url || selectedVilla.img
            );

            const payload = {
                villa_id: Number(selectedVilla.id),
                villa_detail_id: Number(selectedUnit.id_detail),
                villa_name: selectedVilla.name || "Villa",
                room_name: selectedUnit.bed_info || selectedUnit.room_type || "Unit Villa",
                check_in: checkIn,
                check_out: checkOut,
                guests: Number(guests),
                full_name: fullName.trim(),
                email: email.trim(),
                whatsapp: whatsapp.trim(),
                total_price: Number(totalPrice),
                payment_method: "Transfer Bank BCA",
                payment_type: "Manual",
                status: "Menunggu Pembayaran",
                villa_img: villaImage,
                addons_info: activeAddons
            };

            const response = await fetch(`${API_BASE_URL}/api/bookings`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.status === 409) {
                setError(data.error || "Unit baru saja dipesan oleh pelanggan lain.");
                await loadUnits();
                setSelectedUnit(null);
                setStep(3);
                return;
            }

            if (!response.ok) {
                throw new Error(data.error || "Gagal membuat booking.");
            }

            const bookingData = {
                ...payload,
                booking_id: data.booking_id,
                order_id: data.order_id,
                total_price: Number(data.total_price ?? payload.total_price),
                status: data.booking_status || "Menunggu Pembayaran"
            };

            navigate("/payment", {
                state: {
                    bookingData,
                    villa: selectedVilla
                }
            });
        } catch (err) {
            console.error("Booking error:", err);
            setError(err.message || "Terjadi kesalahan saat membuat booking.");
        } finally {
            setLoadingBooking(false);
        }
    };

    const getUnitImage = (unit) => {
        if (unit?.image_url) {
            return villaImageUrl(selectedVilla?.id, unit.image_url);
        }
        if (unit?.img && String(unit.img).startsWith("http")) {
            return villaImageUrl(selectedVilla?.id, unit.img);
        }
        if (unit?.img) {
            return villaImageUrl(
                selectedVilla?.id,
                `rooms/room_${unit.id_detail}/${unit.img}`
            );
        }
        return villaImageUrl(selectedVilla?.id, "utama.png");
    };

    const formatRupiah = (value) => {
        return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
    };

    const formatDate = (date) => {
        if (!date) return "-";
        const parsed = new Date(`${date}T00:00:00`);
        return parsed.toLocaleDateString(isEn ? "en-US" : "id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    const availableUnits = units.filter((unit) => unit.is_available);

    return (
        <div className="booking-page">
            <Navbar />
            <main className="booking-container">
                <div className="booking-header">
                    <button className="booking-back" onClick={() => navigate(-1)}>
                        <FaArrowLeft /> {t("btn_back")}
                    </button>
                    <h1>{t("booking_flow_title")}</h1>
                    <p>{t("booking_flow_subtitle")}</p>
                </div>

                <div className="booking-stepper">
                    {[
                        { number: 1, label: t("step_villa") },
                        { number: 2, label: t("step_date") },
                        { number: 3, label: t("step_unit") },
                        { number: 4, label: t("step_guest") }
                    ].map((item) => (
                        <div
                            key={item.number}
                            className={`step-item ${step >= item.number ? "active" : ""}`}
                        >
                            <div className="step-number">
                                {step > item.number ? <FaCheckCircle /> : item.number}
                            </div>
                            <span>{item.label}</span>
                        </div>
                    ))}
                </div>

                {error && <div className="booking-error">{error}</div>}

                {step === 1 && (
                    <section className="booking-section">
                        <div className="section-title">
                            <span>1</span>
                            <div>
                                <h2>{t("step1_title")}</h2>
                                <p>{t("step1_desc")}</p>
                            </div>
                        </div>

                        {loadingVillas ? (
                            <div className="booking-loading">{isEn ? "Loading villas..." : "Memuat daftar villa..."}</div>
                        ) : (
                            <div className="villa-selection-grid">
                                {villas.map((villa) => (
                                    <button
                                        type="button"
                                        key={villa.id}
                                        className={`villa-select-card ${String(selectedVilla?.id) === String(villa.id) ? "selected" : ""}`}
                                        onClick={() => handleSelectVilla(villa)}
                                    >
                                        <img
                                            src={villaImageUrl(villa.id, villa.img)}
                                            alt={villa.name}
                                            onError={(event) => handleVillaImageError(event, villa.id)}
                                        />
                                        <div className="villa-select-content">
                                            <h3>{villa.name}</h3>
                                            <p><FaMapMarkerAlt /> {villa.location || "Yogyakarta"}</p>
                                            <div className="villa-meta">
                                                <span><FaUsers /> {villa.guests || 0} {t("tamu")}</span>
                                                <strong>{formatRupiah(getPublicPrice(villa.price))}{t("price_per_night")}</strong>
                                            </div>
                                        </div>
                                        {String(selectedVilla?.id) === String(villa.id) && (
                                            <div className="villa-selected-badge">
                                                <FaCheckCircle /> {isEn ? "Selected" : "Dipilih"}
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>
                        )}

                        {selectedVilla && (
                            <div className="section-actions">
                                <button className="primary-button" onClick={() => setStep(2)}>
                                    {t("btn_continue_step")} <FaArrowRight />
                                </button>
                            </div>
                        )}
                    </section>
                )}

                {step === 2 && (
                    <section className="booking-section">
                        <div className="section-title">
                            <span>2</span>
                            <div>
                                <h2>{t("step2_title")}</h2>
                                <p>{t("step2_desc")}</p>
                            </div>
                        </div>

                        {selectedVilla && (
                            <div className="selected-villa-summary">
                                <img
                                    src={villaImageUrl(selectedVilla.id, selectedVilla.img)}
                                    alt={selectedVilla.name}
                                    onError={(event) => handleVillaImageError(event, selectedVilla.id)}
                                />
                                <div>
                                    <strong>{selectedVilla.name}</strong>
                                    <span><FaMapMarkerAlt /> {selectedVilla.location || "Yogyakarta"}</span>
                                </div>
                                <button type="button" onClick={() => setStep(1)}>{t("change_villa")}</button>
                            </div>
                        )}

                        <div className="booking-form-grid">
                            <div className="form-card">
                                <label><FaCalendarAlt /> {t("checkin_label")}</label>
                                <input
                                    type="date"
                                    value={checkIn}
                                    onChange={(e) => handleDateChange("checkIn", e.target.value)}
                                />
                            </div>

                            <div className="form-card">
                                <label><FaCalendarAlt /> {t("checkout_label")}</label>
                                <input
                                    type="date"
                                    min={checkIn || ""}
                                    value={checkOut}
                                    onChange={(e) => handleDateChange("checkOut", e.target.value)}
                                />
                            </div>

                            <div className="form-card">
                                <label><FaUsers /> {t("guests_label")}</label>
                                <div className="guest-counter">
                                    <button type="button" onClick={decreaseGuests} disabled={guests <= 1}>
                                        <FaMinus />
                                    </button>
                                    <div>
                                        <strong>{guests}</strong>
                                        <span>{t("guest_count_label")}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={increaseGuests}
                                        disabled={guests >= Number(selectedVilla?.guests)}
                                    >
                                        <FaPlus />
                                    </button>
                                </div>
                                <small>{t("max_capacity_note")}: {selectedVilla?.guests || "-"} {t("guest_count_label")}</small>
                            </div>
                        </div>

                        {checkIn && checkOut && nights > 0 && (
                            <div className="stay-info">
                                <FaCheckCircle />
                                <div>
                                    <strong>{nights} {t("nights")}</strong>
                                    <span>{formatDate(checkIn)} — {formatDate(checkOut)}</span>
                                </div>
                            </div>
                        )}

                        <div className="section-actions">
                            <button className="secondary-button" onClick={() => setStep(1)}>
                                <FaArrowLeft /> {t("btn_back")}
                            </button>
                            <button className="primary-button" onClick={handleContinueToUnits}>
                                {t("check_units_btn")} <FaArrowRight />
                            </button>
                        </div>
                    </section>
                )}

                {step === 3 && (
                    <section className="booking-section">
                        <div className="section-title">
                            <span>3</span>
                            <div>
                                <h2>{t("step3_title")}</h2>
                                <p>{t("step3_desc")}</p>
                            </div>
                        </div>

                        <div className="booking-info-strip">
                            <div><span>{t("step_villa")}</span><strong>{selectedVilla?.name}</strong></div>
                            <div><span>{t("step_date")}</span><strong>{formatDate(checkIn)} - {formatDate(checkOut)}</strong></div>
                            <div><span>{t("guests_label")}</span><strong>{guests} {t("guest_count_label")}</strong></div>
                            <button type="button" onClick={() => setStep(2)}>{t("strip_change")}</button>
                        </div>

                        {loadingUnits ? (
                            <div className="booking-loading">
                                <div className="loading-spinner"></div>
                                <p>{isEn ? "Checking unit availability..." : "Mengecek ketersediaan unit..."}</p>
                            </div>
                        ) : units.length === 0 ? (
                            <div className="empty-units">
                                <div>🏠</div>
                                <h3>{isEn ? "No units available" : "Belum ada unit"}</h3>
                                <p>{isEn ? "No units available for the selected dates." : "Tidak ada unit yang dapat ditampilkan untuk pilihan tersebut."}</p>
                            </div>
                        ) : (
                            <>
                                <div className="availability-summary">
                                    <FaCheckCircle />
                                    <span>
                                        <strong>{availableUnits.length} {t("unit_avail_summary")}</strong> {units.length} unit
                                    </span>
                                </div>

                                <div className="unit-hint-banner">
                                    <span>{t("unit_tip_banner")}</span>
                                </div>

                                <div className="unit-selection-grid">
                                    {sortedUnits.map((unit) => {
                                        const isSelected = String(selectedUnit?.id_detail) === String(unit.id_detail);
                                        const disabled = !unit.is_available;
                                        const displayPrice = getUnitPrice(unit);

                                        return (
                                            <button
                                                type="button"
                                                key={unit.id_detail}
                                                disabled={disabled}
                                                className={`unit-select-card ${isSelected ? "selected" : ""} ${disabled ? "unavailable" : ""}`}
                                                onClick={() => handleSelectUnit(unit)}
                                            >
                                                <div className="unit-image-wrapper">
                                                    <img
                                                        src={villaImageUrl(selectedVilla?.id, getUnitImage(unit))}
                                                        alt={unit.bed_info}
                                                        onError={(event) => handleVillaImageError(event, selectedVilla?.id)}
                                                    />
                                                    {disabled && (
                                                        <div className="unit-unavailable-overlay">
                                                            <span>{t("unit_unavailable_overlay")}</span>
                                                        </div>
                                                    )}
                                                    {isSelected && !disabled && (
                                                        <div className="unit-selected-icon">
                                                            <FaCheckCircle />
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="unit-content">
                                                    <div className="unit-title-row">
                                                        <h3>{translateRoomName(unit.bed_info || unit.room_type || (isEn ? "Villa Unit" : "Unit Villa"), isEn)}</h3>
                                                        {isSelected && !disabled && (
                                                            <span className="selected-label">{t("unit_currently_selected")}</span>
                                                        )}
                                                    </div>

                                                    <div className="unit-capacity">
                                                        <span><FaUsers /> {t("unit_max_guest")} {unit.max_guests} {t("tamu")}</span>
                                                    </div>

                                                    <p className="unit-description">
                                                        {unit.description || (isEn ? "Comfortable unit with complete facilities." : "Unit nyaman dengan fasilitas lengkap.")}
                                                    </p>

                                                    <div className="unit-bottom">
                                                        <strong>
                                                            {formatRupiah(displayPrice)}
                                                            <small>{t("price_per_night")}</small>
                                                        </strong>

                                                        {disabled ? (
                                                            <span className="unavailable-text">
                                                                ⚠️ {unit.unavailable_reason || t("unit_unavailable_overlay")}
                                                            </span>
                                                        ) : isSelected ? (
                                                            <span className="selected-active-badge">
                                                                <FaCheckCircle style={{ marginRight: "4px" }} /> {t("unit_active_selected")}
                                                            </span>
                                                        ) : (
                                                            <span className="available-switch-badge">
                                                                {t("unit_select_this")}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        <div className="section-actions">
                            <button className="secondary-button" onClick={() => setStep(2)}>
                                <FaArrowLeft /> {t("btn_back")}
                            </button>
                            <button
                                className="primary-button"
                                disabled={!selectedUnit || !selectedUnit.is_available}
                                onClick={handleContinueToCustomer}
                            >
                                {t("btn_continue_step")} <FaArrowRight />
                            </button>
                        </div>
                    </section>
                )}

                {step === 4 && (
                    <section className="booking-section">
                        <div className="section-title">
                            <span>4</span>
                            <div>
                                <h2>{t("step4_title")}</h2>
                                <p>{t("step4_desc")}</p>
                            </div>
                        </div>

                        <div className="customer-layout">
                            <div className="customer-form">
                                <div className="input-group">
                                    <label>{t("fullname_label")}</label>
                                    <input
                                        type="text"
                                        placeholder={t("fullname_placeholder")}
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                    />
                                </div>

                                <div className="input-group">
                                    <label>{t("email_label")}</label>
                                    <input
                                        type="email"
                                        placeholder="contoh@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>

                                <div className="input-group">
                                    <label>{t("whatsapp_label")}</label>
                                    <input
                                        type="tel"
                                        placeholder="08xxxxxxxxxx"
                                        value={whatsapp}
                                        onChange={(e) => setWhatsapp(e.target.value)}
                                    />
                                </div>

                                {selectedUnit?.addons && selectedUnit.addons.length > 0 && (
                                    <div className="addon-section">
                                        <h3>{t("addon_services")}</h3>
                                        <p>{t("addon_services_desc")}</p>
                                        <div className="addon-list">
                                            {selectedUnit.addons.map((addon) => (
                                                <label
                                                    key={addon.id}
                                                    className={`addon-item ${selectedAddons[addon.id] ? "selected" : ""}`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={!!selectedAddons[addon.id]}
                                                        onChange={() => toggleAddon(addon.id)}
                                                    />
                                                    <div>
                                                        <strong>{addon.name}</strong>
                                                        <span>{addon.addon_type}</span>
                                                    </div>
                                                    <b>{formatRupiah(addon.price)}{t("per_day")}</b>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <aside className="booking-summary">
                                <h3>{t("booking_summary_title")}</h3>
                                <div className="summary-villa">
                                    <img
                                        src={villaImageUrl(selectedVilla?.id, getUnitImage(selectedUnit))}
                                        alt={selectedVilla?.name}
                                        onError={(event) => handleVillaImageError(event, selectedVilla?.id)}
                                    />
                                    <div>
                                        <strong>{selectedVilla?.name}</strong>
                                        <span>{translateRoomName(selectedUnit?.bed_info || selectedUnit?.room_type, isEn)}</span>
                                    </div>
                                </div>

                                <div className="summary-row"><span>{t("checkin_label")}</span><strong>{formatDate(checkIn)}</strong></div>
                                <div className="summary-row"><span>{t("checkout_label")}</span><strong>{formatDate(checkOut)}</strong></div>
                                <div className="summary-row"><span>{t("guests_label")}</span><strong>{guests} {t("guest_count_label")}</strong></div>
                                <div className="summary-row"><span>{t("duration")}</span><strong>{nights} {t("nights")}</strong></div>
                                <hr />
                                <div className="summary-row">
                                    <span>{t("room_subtotal")} ({formatRupiah(pricePerNight)} x {nights} {t("nights")})</span>
                                    <strong>{formatRupiah(roomTotal)}</strong>
                                </div>

                                {addonsTotal > 0 && (
                                    <div className="summary-row">
                                        <span>{t("service_subtotal")}</span>
                                        <strong>{formatRupiah(addonsTotal)}</strong>
                                    </div>
                                )}

                                <div className="summary-total">
                                    <span>{t("total")}</span>
                                    <strong>{formatRupiah(totalPrice)}</strong>
                                </div>

                                <div className="payment-method-info">
                                    <strong>{t("payment_method_label")}</strong>
                                    <span>{t("bca_transfer_label")}</span>
                                    <small>{t("bca_transfer_desc")}</small>
                                </div>
                            </aside>
                        </div>

                        <div className="section-actions">
                            <button className="secondary-button" onClick={() => setStep(3)}>
                                <FaArrowLeft /> {t("btn_back")}
                            </button>
                            <button
                                className="primary-button payment-button"
                                onClick={handlePayment}
                                disabled={loadingBooking}
                            >
                                {loadingBooking ? t("processing") : <>{t("btn_create_booking")} <FaArrowRight /></>}
                            </button>
                        </div>
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
}

export default Booking;